import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { isUniqueViolation } from "@/db/errors";
import { photos } from "@/db/schema/photos";
import { computePhotoCompletion } from "@/lib/completion";
import { processImage, UnreadableImageError } from "@/lib/images";
import {
  deleteObjects,
  getObjectInfo,
  readObject,
  writeObject,
} from "@/lib/storage";

import {
  derivedKeys,
  detectStoredExtension,
  DUPLICATE_NAME_MESSAGE,
  listScanFileKeys,
  MAX_UPLOAD_BYTES,
  parseOriginalKey,
  tooLargeMessage,
} from "./upload";

// Last step of an import, shared by the import page (after the browser has
// sent the file to storage) and the bulk import script (after it has); and
// the same checks for a back scan, sent from the photo's page.

/** A refused file; the message is shown to the user, in French. */
export class PhotoImportError extends Error {}

const PHOTO_NOT_FOUND =
  "Cette photo n’existe plus : elle a peut-être été supprimée.";

/**
 * Checks the original stored under `key` (size, real type, readable) and
 * writes its thumbnail and web image. A refused original is deleted from
 * storage. `original` saves reading back a file the caller has just sent.
 */
async function prepareOriginal(
  key: string,
  original?: Buffer,
): Promise<{ width: number; height: number }> {
  const parsed = parseOriginalKey(key);
  if (!parsed) throw new PhotoImportError("Clé de fichier invalide.");

  const refuse = async (message: string): Promise<never> => {
    await deleteObjects([key]);
    throw new PhotoImportError(message);
  };

  const info = await getObjectInfo(key);
  if (!info) {
    throw new PhotoImportError(
      "Le fichier n’est pas arrivé dans le stockage : réessayez.",
    );
  }
  if (info.size > MAX_UPLOAD_BYTES) return refuse(tooLargeMessage(info.size));

  const buffer = original ?? (await readObject(key));
  // The first bytes say what the file really is.
  if (detectStoredExtension(buffer) !== parsed.extension) {
    return refuse("Ce fichier n’est pas un vrai JPEG ou PDF.");
  }

  let image;
  try {
    image = await processImage(buffer, parsed.extension);
  } catch (error) {
    if (error instanceof UnreadableImageError) {
      return refuse("Ce fichier est illisible : il est peut-être abîmé.");
    }
    throw error;
  }

  const keys = derivedKeys(parsed.uuid);
  await Promise.all([
    writeObject(keys.thumb, image.thumb, "image/webp"),
    writeObject(keys.web, image.web, "image/webp"),
  ]);
  return { width: image.width, height: image.height };
}

/** True when a photo was already imported from a file of this name. */
async function isNameTaken(originalFilename: string): Promise<boolean> {
  const [photo] = await db
    .select({ id: photos.id })
    .from(photos)
    .where(eq(photos.originalFilename, originalFilename));
  return photo !== undefined;
}

/**
 * Checks the original stored under `key`, makes its thumbnail and web image,
 * and creates the photo. A refused original is deleted from storage.
 */
export async function saveImportedPhoto({
  key,
  originalFilename,
  createdBy,
  original,
}: {
  key: string;
  originalFilename: string;
  createdBy: string;
  original?: Buffer;
}): Promise<{ id: number }> {
  if (await isNameTaken(originalFilename)) {
    await deleteObjects([key]);
    throw new PhotoImportError(DUPLICATE_NAME_MESSAGE);
  }
  const image = await prepareOriginal(key, original);

  try {
    const [photo] = await db
      .insert(photos)
      .values({
        originalFilename,
        frontKey: key,
        width: image.width,
        height: image.height,
        createdBy,
        // Nothing is documented yet: 0, but computed like every other write.
        completionScore: computePhotoCompletion({
          title: null,
          dateStart: null,
          placeId: null,
          caption: null,
          appearanceCount: 0,
        }),
      })
      .returning({ id: photos.id });
    return photo;
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    // The same upload finished twice (a second click, a replayed request):
    // its files belong to the photo already saved, they stay.
    const [saved] = await db
      .select({ id: photos.id })
      .from(photos)
      .where(eq(photos.frontKey, key));
    if (saved) throw new PhotoImportError("Ce fichier est déjà importé.");
    // Another file of the same name was saved meanwhile.
    await deleteObjects(listScanFileKeys([key]));
    throw new PhotoImportError(DUPLICATE_NAME_MESSAGE);
  }
}

/**
 * Checks a back scan stored under `key`, makes its images and attaches it to
 * the photo. The back scan it replaces, if any, is deleted from storage.
 */
export async function saveBackScan({
  photoId,
  key,
}: {
  photoId: number;
  key: string;
}): Promise<void> {
  await prepareOriginal(key);

  const previousKey = await db.transaction(async (tx) => {
    // Locked: two back scans sent at once are saved one after the other,
    // and the first one's files are deleted, not left behind.
    const [photo] = await tx
      .select({ backKey: photos.backKey })
      .from(photos)
      .where(eq(photos.id, photoId))
      .for("update");
    if (!photo) return undefined;
    await tx.update(photos).set({ backKey: key }).where(eq(photos.id, photoId));
    return photo.backKey;
  });

  if (previousKey === undefined) {
    await deleteObjects(listScanFileKeys([key]));
    throw new PhotoImportError(PHOTO_NOT_FOUND);
  }
  if (previousKey) await deleteScanFiles([previousKey]);
}

/**
 * Deletes the files of scans no longer used, once the database no longer
 * points to them. A failure only leaves unused files behind: it is logged,
 * not shown (the change itself is saved).
 */
export async function deleteScanFiles(
  originalKeys: (string | null)[],
): Promise<void> {
  try {
    await deleteObjects(listScanFileKeys(originalKeys));
  } catch (error) {
    console.error("Scan files could not be deleted", originalKeys, error);
  }
}
