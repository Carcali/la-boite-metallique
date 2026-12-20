import "server-only";

import { asc, count, desc, eq, inArray, sql } from "drizzle-orm";

import { db } from "@/db";
import { appearances } from "@/db/schema/appearances";
import { users } from "@/db/schema/auth";
import { chapters } from "@/db/schema/chapters";
import { people } from "@/db/schema/people";
import { photos } from "@/db/schema/photos";
import { places } from "@/db/schema/places";
import { formatPersonName } from "@/lib/people/format";
import { formatPlaceLabel } from "@/lib/places/options";
import { createReadUrl } from "@/lib/storage";

import { getPhotoLabel } from "./format";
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

function derivedKeysOf(originalKey: string) {
  const parsed = parseOriginalKey(originalKey);
  if (!parsed) throw new Error(`Not an original's key: ${originalKey}`);
  return derivedKeys(parsed.uuid);
}

/** The URL of a scan's thumbnail (400 px), from its original's key. */
export async function getThumbnailUrl(originalKey: string): Promise<string> {
  return createReadUrl(derivedKeysOf(originalKey).thumb);
}

export type ScanUrls = {
  /** The image shown on the photo's page (1600 px). */
  web: string;
  /** The scanned file itself (JPEG or PDF). */
  original: string;
};

async function getScanUrls(originalKey: string): Promise<ScanUrls> {
  const [web, original] = await Promise.all([
    createReadUrl(derivedKeysOf(originalKey).web),
    createReadUrl(originalKey),
  ]);
  return { web, original };
}

/** Signed URLs of a photo's front scan, and of its back scan if any. */
export async function getPhotoScanUrls(photo: {
  frontKey: string;
  backKey: string | null;
}): Promise<{ front: ScanUrls; back: ScanUrls | null }> {
  const [front, back] = await Promise.all([
    getScanUrls(photo.frontKey),
    photo.backKey ? getScanUrls(photo.backKey) : null,
  ]);
  return { front, back };
}

/** A photo with its place, its chapter (and number) and who added it. */
export async function getPhoto(id: number) {
  const [row] = await db
    .select({
      photo: photos,
      place: { id: places.id, name: places.name, city: places.city },
      chapter: { id: chapters.id, title: chapters.title },
      createdByName: users.name,
    })
    .from(photos)
    .leftJoin(places, eq(photos.placeId, places.id))
    .leftJoin(chapters, eq(photos.chapterId, chapters.id))
    .innerJoin(users, eq(photos.createdBy, users.id))
    .where(eq(photos.id, id));
  if (!row) return null;
  return {
    ...row.photo,
    label: getPhotoLabel(row.photo),
    place: row.place
      ? { id: row.place.id, label: formatPlaceLabel(row.place) }
      : null,
    chapter: row.chapter,
    createdByName: row.createdByName,
  };
}

export type PhotoDeletionImpact = {
  appearanceCount: number;
  /** Names of the people whose portrait the photo is. */
  portraitOf: string[];
};

/** What deleting the photo also changes, said before confirming. */
export async function getPhotoDeletionImpact(
  id: number,
): Promise<PhotoDeletionImpact> {
  const [[appearanceCount], portraits] = await Promise.all([
    db
      .select({ value: count() })
      .from(appearances)
      .where(eq(appearances.photoId, id)),
    db
      .select({
        firstName: people.firstName,
        lastName: people.lastName,
        birthName: people.birthName,
      })
      .from(people)
      .where(eq(people.portraitPhotoId, id)),
  ]);
  return {
    appearanceCount: appearanceCount.value,
    portraitOf: portraits.map(formatPersonName),
  };
}

/** A person's portrait: the thumbnail of the chosen photo. */
export async function getPortrait(
  photoId: number,
): Promise<{ photoId: number; thumbUrl: string } | null> {
  const [photo] = await db
    .select({ frontKey: photos.frontKey })
    .from(photos)
    .where(eq(photos.id, photoId));
  if (!photo) return null;
  return { photoId, thumbUrl: await getThumbnailUrl(photo.frontKey) };
}

/** The photos a person appears on, oldest first (undated ones last). */
export async function listPersonPhotos(personId: number) {
  const rows = await db
    .select({
      id: photos.id,
      title: photos.title,
      originalFilename: photos.originalFilename,
      frontKey: photos.frontKey,
      certainty: appearances.certainty,
    })
    .from(appearances)
    .innerJoin(photos, eq(appearances.photoId, photos.id))
    .where(eq(appearances.personId, personId))
    .orderBy(sql`${photos.dateStart} nulls last`, asc(photos.id));

  return Promise.all(
    rows.map(async (row) => ({
      id: row.id,
      label: getPhotoLabel(row),
      certainty: row.certainty,
      thumbUrl: await getThumbnailUrl(row.frontKey),
    })),
  );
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
      label: getPhotoLabel(row),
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
