import "server-only";

import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  gte,
  inArray,
  isNull,
  lt,
  lte,
  max,
  min,
  or,
  sql,
  type SQL,
} from "drizzle-orm";

import { db } from "@/db";
import { inFrenchOrder } from "@/db/collation";
import { appearances } from "@/db/schema/appearances";
import { users } from "@/db/schema/auth";
import { chapters } from "@/db/schema/chapters";
import { people } from "@/db/schema/people";
import { photos } from "@/db/schema/photos";
import { places } from "@/db/schema/places";
import { listChapterOptions } from "@/lib/chapters/queries";
import { formatFuzzyDate } from "@/lib/dates";
import { formatPersonName } from "@/lib/people/format";
import { buildPersonOptions, type PersonOption } from "@/lib/people/options";
import {
  buildPlaceOptions,
  formatPlaceLabel,
  type PlaceOption,
} from "@/lib/places/options";
import { createReadUrl } from "@/lib/storage";

import { fitWithin, getPhotoLabel } from "./format";
import {
  getDecadeRange,
  listDecades,
  NONE,
  type GalleryFilters,
} from "./search-params";
import { derivedKeys, parseOriginalKey, WEB_SIZE } from "./upload";

/** Photos per gallery page (a multiple of most row lengths). */
export const GALLERY_PAGE_SIZE = 48;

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

export type GalleryPhoto = PhotoThumbnail & {
  /** The 1600 px image shown in the viewer, and its size. */
  web: { url: string; width: number; height: number };
  date: string | null;
  place: string | null;
  caption: string | null;
  /** Names of the people on the photo, in French order. */
  people: string[];
};

/** The SQL conditions of the gallery's filters (all must hold). */
function galleryConditions(filters: GalleryFilters): SQL[] {
  const conditions: SQL[] = [];
  if (filters.person.length > 0) {
    // Photos where every chosen person appears: as many appearances among
    // them as people chosen (one appearance per person and photo at most).
    conditions.push(
      inArray(
        photos.id,
        db
          .select({ photoId: appearances.photoId })
          .from(appearances)
          .where(inArray(appearances.personId, filters.person))
          .groupBy(appearances.photoId)
          .having(sql`count(*) = ${filters.person.length}`),
      ),
    );
  }
  if (filters.place !== null)
    conditions.push(eq(photos.placeId, filters.place));
  if (filters.decade === NONE) {
    conditions.push(isNull(photos.dateStart));
  } else if (filters.decade !== null) {
    // Every photo whose date range touches the decade: "vers 1950"
    // (1948–1952) is in the 1940s and in the 1950s.
    const decade = getDecadeRange(filters.decade);
    conditions.push(
      lte(photos.dateStart, decade.end),
      gte(photos.dateEnd, decade.start),
    );
  }
  if (filters.chapter === NONE) {
    conditions.push(isNull(photos.chapterId));
  } else if (filters.chapter !== null) {
    conditions.push(eq(photos.chapterId, filters.chapter));
  }
  if (filters.incomplete) conditions.push(lt(photos.completionScore, 100));
  return conditions;
}

/** Names of the people on each photo, in French order. */
async function listPeopleByPhoto(
  photoIds: number[],
): Promise<Map<number, string[]>> {
  const names = new Map<number, string[]>();
  if (photoIds.length === 0) return names;
  const rows = await db
    .select({
      photoId: appearances.photoId,
      firstName: people.firstName,
      lastName: people.lastName,
      birthName: people.birthName,
    })
    .from(appearances)
    .innerJoin(people, eq(appearances.personId, people.id))
    .where(inArray(appearances.photoId, photoIds))
    .orderBy(inFrenchOrder(people.firstName), asc(people.id));
  for (const row of rows) {
    names.set(row.photoId, [
      ...(names.get(row.photoId) ?? []),
      formatPersonName(row),
    ]);
  }
  return names;
}

/**
 * One page of the gallery: the photos that match every filter, oldest first
 * (undated ones last) or latest imported first, with what the viewer shows.
 */
export async function listGalleryPhotos(filters: GalleryFilters) {
  const where = and(...galleryConditions(filters));
  const [{ total }] = await db
    .select({ total: count() })
    .from(photos)
    .where(where);
  const pageCount = Math.max(1, Math.ceil(total / GALLERY_PAGE_SIZE));
  const page = Math.min(Math.max(1, filters.page), pageCount);

  const rows = await db
    .select({
      id: photos.id,
      title: photos.title,
      originalFilename: photos.originalFilename,
      width: photos.width,
      height: photos.height,
      frontKey: photos.frontKey,
      dateStart: photos.dateStart,
      datePrecision: photos.datePrecision,
      caption: photos.caption,
      place: { name: places.name, city: places.city },
    })
    .from(photos)
    .leftJoin(places, eq(photos.placeId, places.id))
    .where(where)
    .orderBy(
      ...(filters.sort === "recent"
        ? [desc(photos.createdAt), desc(photos.id)]
        : [
            sql`${photos.dateStart} nulls last`,
            asc(photos.dateEnd),
            asc(photos.id),
          ]),
    )
    .limit(GALLERY_PAGE_SIZE)
    .offset((page - 1) * GALLERY_PAGE_SIZE);

  const peopleByPhoto = await listPeopleByPhoto(rows.map((row) => row.id));
  const items: GalleryPhoto[] = await Promise.all(
    rows.map(async (row) => {
      const keys = derivedKeysOf(row.frontKey);
      const [thumbUrl, webUrl] = await Promise.all([
        createReadUrl(keys.thumb),
        createReadUrl(keys.web),
      ]);
      return {
        id: row.id,
        label: getPhotoLabel(row),
        width: row.width,
        height: row.height,
        thumbUrl,
        web: { url: webUrl, ...fitWithin(row.width, row.height, WEB_SIZE) },
        date: formatFuzzyDate({
          start: row.dateStart,
          precision: row.datePrecision,
        }),
        place: row.place ? formatPlaceLabel(row.place) : null,
        caption: row.caption,
        people: peopleByPhoto.get(row.id) ?? [],
      };
    }),
  );

  return { items, total, page, pageCount };
}

export type GalleryFilterOptions = {
  people: PersonOption[];
  places: PlaceOption[];
  decades: number[];
  chapters: { id: number; label: string }[];
};

/**
 * What the gallery's filters offer: the people on at least one photo, the
 * places of the photos, the decades their dates cover, every chapter. The
 * chosen values are always included, even without a photo (a shared link).
 */
export async function getGalleryFilterOptions(
  filters: GalleryFilters,
): Promise<GalleryFilterOptions> {
  const chosenPeople =
    filters.person.length > 0 ? inArray(people.id, filters.person) : undefined;
  const chosenPlace =
    filters.place !== null ? eq(places.id, filters.place) : undefined;

  const [personRows, placeRows, [range], chapterOptions] = await Promise.all([
    db
      .select({
        id: people.id,
        firstName: people.firstName,
        lastName: people.lastName,
        birthName: people.birthName,
        sex: people.sex,
        birthDateStart: people.birthDateStart,
        birthDatePrecision: people.birthDatePrecision,
      })
      .from(people)
      .where(
        or(
          exists(
            db
              .select({ one: sql`1` })
              .from(appearances)
              .where(eq(appearances.personId, people.id)),
          ),
          chosenPeople,
        ),
      )
      .orderBy(
        sql`${inFrenchOrder(sql`coalesce(${people.lastName}, ${people.birthName})`)} nulls last`,
        inFrenchOrder(people.firstName),
        asc(people.id),
      ),
    db
      .select({ id: places.id, name: places.name, city: places.city })
      .from(places)
      .where(
        or(
          exists(
            db
              .select({ one: sql`1` })
              .from(photos)
              .where(eq(photos.placeId, places.id)),
          ),
          chosenPlace,
        ),
      )
      .orderBy(inFrenchOrder(places.name), asc(places.id)),
    db
      .select({ earliest: min(photos.dateStart), latest: max(photos.dateEnd) })
      .from(photos),
    listChapterOptions(),
  ]);

  const decades = listDecades(range.earliest, range.latest);
  if (typeof filters.decade === "number" && !decades.includes(filters.decade)) {
    decades.push(filters.decade);
    decades.sort((a, b) => a - b);
  }

  return {
    people: buildPersonOptions(personRows),
    places: buildPlaceOptions(placeRows),
    decades,
    chapters: chapterOptions,
  };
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

/**
 * Photos still to complete (completion below 100 %): the count shown next to
 * "File à compléter" in the sidebar. Same rule as the gallery's `incomplete`
 * filter.
 */
export async function countIncompletePhotos(): Promise<number> {
  const [row] = await db
    .select({ value: count() })
    .from(photos)
    .where(lt(photos.completionScore, 100));
  return row?.value ?? 0;
}
