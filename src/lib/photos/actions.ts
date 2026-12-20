"use server";

import { count, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import { isForeignKeyViolation } from "@/db/errors";
import { appearances } from "@/db/schema/appearances";
import { chapters } from "@/db/schema/chapters";
import { people } from "@/db/schema/people";
import { photos } from "@/db/schema/photos";
import type { DeleteState } from "@/lib/action-state";
import { computePhotoCompletion } from "@/lib/completion";
import { requireRole } from "@/lib/guards";
import { refreshPersonScores } from "@/lib/people/score";
import { resolvePlaceIds } from "@/lib/places/resolve";
import { DELETER_ROLES, EDITOR_ROLES } from "@/lib/roles";
import { createUploadUrl } from "@/lib/storage";
import { idSchema } from "@/lib/validation";

import {
  deleteScanFiles,
  PhotoImportError,
  saveBackScan,
  saveImportedPhoto,
} from "./import";
import { getThumbnailUrl, listImportedFilenames } from "./queries";
import {
  buildOriginalKey,
  completeBackUploadSchema,
  completeUploadSchema,
  DUPLICATE_NAME_MESSAGE,
  uploadRequestSchema,
} from "./upload";
import { photoSchema, readPhotoForm, type PhotoFormState } from "./validation";

// Importing a scan from the import page, in three steps:
// 1. requestPhotoUpload: the server chooses the key and signs an upload URL;
// 2. the browser sends the file straight to storage (no size limit from Next.js);
// 3. completePhotoUpload: the server checks the file, makes the thumbnails and
//    creates the photo.
// A back scan, sent from the photo's page, takes the same three steps.

const PHOTO_NOT_FOUND =
  "Cette photo n’existe plus : elle a peut-être été supprimée.";

/**
 * A photo shows up in many pages (gallery, people, places, chapters): after
 * a change, every page is refreshed.
 */
function revalidatePhotos() {
  revalidatePath("/", "layout");
}

export type UploadTicket = { key: string; url: string } | { error: string };

/** The key and signed URL of a new original, once the request is checked. */
async function createTicket(
  request: unknown,
  check: (filename: string) => Promise<string | null>,
): Promise<UploadTicket> {
  const parsed = uploadRequestSchema.safeParse(request);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const refusal = await check(parsed.data.filename);
  if (refusal) return { error: refusal };

  // The key is chosen here, never by the browser.
  const key = buildOriginalKey(parsed.data.type, crypto.randomUUID());
  const url = await createUploadUrl({
    key,
    contentType: parsed.data.type,
    contentLength: parsed.data.size,
  });
  return { key, url };
}

export async function requestPhotoUpload(
  // Plain values from the browser: everything is checked by zod below.
  request: { filename: string; type: string; size: number },
): Promise<UploadTicket> {
  await requireRole(...EDITOR_ROLES);

  // Refused before sending: no need to upload 25 Mo for nothing. Checked
  // again when the photo is saved (and by the database).
  return createTicket(request, async (filename) => {
    const imported = await listImportedFilenames([filename]);
    return imported.size > 0 ? DUPLICATE_NAME_MESSAGE : null;
  });
}

export type UploadResult =
  { photo: { id: number; thumbUrl: string } } | { error: string };

export async function completePhotoUpload(upload: {
  key: string;
  filename: string;
}): Promise<UploadResult> {
  const user = await requireRole(...EDITOR_ROLES);

  const parsed = completeUploadSchema.safeParse(upload);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  try {
    const photo = await saveImportedPhoto({
      key: parsed.data.key,
      originalFilename: parsed.data.filename,
      createdBy: user.id,
    });
    revalidatePath("/gallery");
    return {
      photo: { id: photo.id, thumbUrl: await getThumbnailUrl(parsed.data.key) },
    };
  } catch (error) {
    if (error instanceof PhotoImportError) return { error: error.message };
    throw error;
  }
}

/** Bound in the photo's page: requestBackUpload.bind(null, photoId). */
export async function requestBackUpload(
  photoId: number,
  request: { filename: string; type: string; size: number },
): Promise<UploadTicket> {
  await requireRole(...EDITOR_ROLES);

  // Bound arguments travel through the browser: they are checked like the rest.
  const id = idSchema.parse(photoId);
  return createTicket(request, async () => {
    const [photo] = await db
      .select({ id: photos.id })
      .from(photos)
      .where(eq(photos.id, id));
    return photo ? null : PHOTO_NOT_FOUND;
  });
}

/** Bound in the photo's page: completeBackUpload.bind(null, photoId). */
export async function completeBackUpload(
  photoId: number,
  upload: { key: string },
): Promise<{ error?: string }> {
  await requireRole(...EDITOR_ROLES);

  const id = idSchema.parse(photoId);
  const parsed = completeBackUploadSchema.safeParse(upload);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  try {
    await saveBackScan({ photoId: id, key: parsed.data.key });
  } catch (error) {
    if (error instanceof PhotoImportError) return { error: error.message };
    throw error;
  }
  revalidatePhotos();
  return {};
}

/** Bound in the photo's page: removeBackScan.bind(null, photoId). */
export async function removeBackScan(photoId: number): Promise<DeleteState> {
  await requireRole(...EDITOR_ROLES);

  const id = idSchema.parse(photoId);
  const removed = await db.transaction(async (tx) => {
    const [photo] = await tx
      .select({ backKey: photos.backKey })
      .from(photos)
      .where(eq(photos.id, id))
      .for("update");
    if (!photo) return null;
    await tx.update(photos).set({ backKey: null }).where(eq(photos.id, id));
    return photo;
  });
  if (!removed) return { error: PHOTO_NOT_FOUND };

  // Once the photo no longer points to them.
  await deleteScanFiles([removed.backKey]);
  revalidatePhotos();
  redirect(`/photos/${id}`);
}

/** Bound in the edit page: updatePhoto.bind(null, photoId). */
export async function updatePhoto(
  photoId: number,
  _previousState: PhotoFormState,
  formData: FormData,
): Promise<PhotoFormState> {
  await requireRole(...EDITOR_ROLES);

  const id = idSchema.parse(photoId);
  const values = readPhotoForm(formData);
  const parsed = photoSchema.safeParse(values);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const input = parsed.data;

  let result: "updated" | "photoNotFound" | "chapterNotFound";
  try {
    // The photo, a new place typed in the place field and the score: together.
    result = await db.transaction(async (tx) => {
      const [photo] = await tx
        .select({ id: photos.id })
        .from(photos)
        .where(eq(photos.id, id));
      if (!photo) return "photoNotFound";
      if (input.chapter !== null) {
        const [chapter] = await tx
          .select({ id: chapters.id })
          .from(chapters)
          .where(eq(chapters.id, input.chapter));
        if (!chapter) return "chapterNotFound";
      }
      const [[placeId], [appearanceCount]] = await Promise.all([
        resolvePlaceIds(tx, [input.place]),
        tx
          .select({ value: count() })
          .from(appearances)
          .where(eq(appearances.photoId, id)),
      ]);
      await tx
        .update(photos)
        .set({
          title: input.title,
          dateStart: input.date?.start ?? null,
          dateEnd: input.date?.end ?? null,
          datePrecision: input.date?.precision ?? null,
          placeId,
          chapterId: input.chapter,
          caption: input.caption,
          completionScore: computePhotoCompletion({
            title: input.title,
            dateStart: input.date?.start ?? null,
            placeId,
            caption: input.caption,
            appearanceCount: appearanceCount.value,
          }),
        })
        .where(eq(photos.id, id));
      return "updated";
    });
  } catch (error) {
    // The chapter was deleted between the check and the update.
    if (!isForeignKeyViolation(error)) throw error;
    result = "chapterNotFound";
  }

  if (result === "photoNotFound") return { formError: PHOTO_NOT_FOUND, values };
  if (result === "chapterNotFound") {
    return {
      errors: {
        chapter: ["Ce chapitre n’existe plus : choisissez-en un autre."],
      },
      values,
    };
  }

  revalidatePhotos();
  redirect(`/photos/${id}`);
}

/**
 * Bound in the photo's page: deletePhoto.bind(null, photoId).
 * Its appearances go with it (cascade), records whose portrait it was lose
 * it (set null): their scores are computed again. Then its files are deleted.
 */
export async function deletePhoto(photoId: number): Promise<DeleteState> {
  await requireRole(...DELETER_ROLES);

  const id = idSchema.parse(photoId);
  const deleted = await db.transaction(async (tx) => {
    const [photo] = await tx
      .select({ frontKey: photos.frontKey, backKey: photos.backKey })
      .from(photos)
      .where(eq(photos.id, id))
      .for("update");
    if (!photo) return null;
    const [identified, portraits] = await Promise.all([
      tx
        .select({ personId: appearances.personId })
        .from(appearances)
        .where(eq(appearances.photoId, id)),
      tx
        .select({ personId: people.id })
        .from(people)
        .where(eq(people.portraitPhotoId, id)),
    ]);
    await tx.delete(photos).where(eq(photos.id, id));
    await refreshPersonScores(
      tx,
      [...identified, ...portraits].map((row) => row.personId),
    );
    return photo;
  });
  if (!deleted) return { error: PHOTO_NOT_FOUND };

  await deleteScanFiles([deleted.frontKey, deleted.backKey]);
  revalidatePhotos();
  redirect("/gallery");
}
