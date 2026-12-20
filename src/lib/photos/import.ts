import "server-only";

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
  MAX_UPLOAD_BYTES,
  parseOriginalKey,
  tooLargeMessage,
} from "./upload";

// Last step of an import, shared by the import page (after the browser has
// sent the file to storage) and the bulk import script (after it has).

/** A refused file; the message is shown to the user, in French. */
export class PhotoImportError extends Error {}

/**
 * Checks the original stored under `key`, makes its thumbnail and web image,
 * and creates the photo. A refused original is deleted from storage.
 * `original` saves reading back a file the caller has just sent.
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
}): Promise<{ id: number; thumbKey: string }> {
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

  let photo: { id: number };
  try {
    [photo] = await db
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
  } catch (error) {
    // The same upload finished twice (a second click, a replayed request).
    if (isUniqueViolation(error)) {
      throw new PhotoImportError("Ce fichier est déjà importé.");
    }
    throw error;
  }
  return { id: photo.id, thumbKey: keys.thumb };
}
