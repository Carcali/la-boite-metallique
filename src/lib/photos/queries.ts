import "server-only";

import { desc, inArray } from "drizzle-orm";

import { db } from "@/db";
import { photos } from "@/db/schema/photos";
import { createReadUrl } from "@/lib/storage";

import { derivedKeys, parseOriginalKey } from "./upload";

/** How many photos the gallery shows for now (filters and pages: next step). */
export const RECENT_PHOTOS_LIMIT = 60;

export type PhotoThumbnail = {
  id: number;
  /** The title, or the scanned file's name until a title is given. */
  label: string;
  width: number;
  height: number;
  /** Signed URL of the 400 px thumbnail. */
  thumbUrl: string;
};

/** The URL of a photo's thumbnail, from its original's key. */
export async function getThumbnailUrl(frontKey: string): Promise<string> {
  const parsed = parseOriginalKey(frontKey);
  if (!parsed) throw new Error(`Not an original's key: ${frontKey}`);
  return createReadUrl(derivedKeys(parsed.uuid).thumb);
}

/** The latest imported photos, newest first. */
export async function listRecentPhotos(): Promise<PhotoThumbnail[]> {
  const rows = await db
    .select({
      id: photos.id,
      title: photos.title,
      originalFilename: photos.originalFilename,
      width: photos.width,
      height: photos.height,
      frontKey: photos.frontKey,
    })
    .from(photos)
    .orderBy(desc(photos.createdAt), desc(photos.id))
    .limit(RECENT_PHOTOS_LIMIT);

  return Promise.all(
    rows.map(async (row) => ({
      id: row.id,
      label: row.title ?? row.originalFilename,
      width: row.width,
      height: row.height,
      thumbUrl: await getThumbnailUrl(row.frontKey),
    })),
  );
}

/** Names of the scans already imported, among the given ones (bulk import). */
export async function listImportedFilenames(
  filenames: string[],
): Promise<Set<string>> {
  if (filenames.length === 0) return new Set();
  const rows = await db
    .select({ originalFilename: photos.originalFilename })
    .from(photos)
    .where(inArray(photos.originalFilename, filenames));
  return new Set(rows.map((row) => row.originalFilename));
}
