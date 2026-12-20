"use server";

import { revalidatePath } from "next/cache";

import { requireRole } from "@/lib/guards";
import { EDITOR_ROLES } from "@/lib/roles";
import { createUploadUrl } from "@/lib/storage";

import { PhotoImportError, saveImportedPhoto } from "./import";
import { getThumbnailUrl } from "./queries";
import {
  buildOriginalKey,
  completeUploadSchema,
  uploadRequestSchema,
} from "./upload";

// Importing a scan from the import page, in three steps:
// 1. requestPhotoUpload: the server chooses the key and signs an upload URL;
// 2. the browser sends the file straight to storage (no size limit from Next.js);
// 3. completePhotoUpload: the server checks the file, makes the thumbnails and
//    creates the photo.

export type UploadTicket = { key: string; url: string } | { error: string };

export async function requestPhotoUpload(
  // Plain values from the browser: everything is checked by zod below.
  request: { filename: string; type: string; size: number },
): Promise<UploadTicket> {
  await requireRole(...EDITOR_ROLES);

  const parsed = uploadRequestSchema.safeParse(request);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  // The key is chosen here, never by the browser.
  const key = buildOriginalKey(parsed.data.type, crypto.randomUUID());
  const url = await createUploadUrl({
    key,
    contentType: parsed.data.type,
    contentLength: parsed.data.size,
  });
  return { key, url };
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
