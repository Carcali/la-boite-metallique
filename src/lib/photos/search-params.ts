import {
  createLoader,
  createParser,
  createSerializer,
  parseAsArrayOf,
  parseAsBoolean,
  parseAsInteger,
  parseAsStringLiteral,
  type inferParserType,
} from "nuqs/server";

import { MAX_YEAR, MIN_YEAR } from "@/lib/dates";
import { parseId } from "@/lib/validation";

// Gallery filters, sort and page, kept in the URL so that a view can be
// shared: /gallery?person=12,15&decade=1950&chapter=none&incomplete=true.
// Read on the server by the loader, changed in the browser by useQueryStates.

/** Photos without one: no date, no chapter. */
export const NONE = "none";

/** At most this many people at once ("X, Y and Z together"). */
export const MAX_FILTER_PEOPLE = 5;

export const GALLERY_SORTS = ["date", "recent"] as const;
export type GallerySort = (typeof GALLERY_SORTS)[number];

export const GALLERY_SORT_LABELS: Record<GallerySort, string> = {
  date: "Ordre chronologique",
  recent: "Dernières importées",
};

/** A row's id in the URL ("12"); anything else is ignored. */
const parseAsId = createParser({
  parse: parseId,
  serialize: String,
});

/** A row's id, or "none". */
const parseAsIdOrNone = createParser<number | typeof NONE>({
  parse: (value) => (value === NONE ? NONE : parseId(value)),
  serialize: String,
});

/** A decade's first year ("1950"), or "none" for undated photos. */
export function parseDecade(value: string): number | typeof NONE | null {
  if (value === NONE) return NONE;
  if (!/^\d{4}$/.test(value)) return null;
  const year = Number(value);
  return year % 10 === 0 && year >= MIN_YEAR && year <= MAX_YEAR ? year : null;
}

const parseAsDecade = createParser<number | typeof NONE>({
  parse: parseDecade,
  serialize: String,
});

export const gallerySearchParams = {
  // Several people: the photos where they all appear together.
  person: parseAsArrayOf(parseAsId).withDefault([]),
  place: parseAsId,
  decade: parseAsDecade,
  chapter: parseAsIdOrNone,
  // Photos whose completion is below 100 %.
  incomplete: parseAsBoolean.withDefault(false),
  sort: parseAsStringLiteral(GALLERY_SORTS).withDefault("date"),
  page: parseAsInteger.withDefault(1),
};

export type GalleryFilters = inferParserType<typeof gallerySearchParams>;

export const loadGallerySearchParams = createLoader(gallerySearchParams);

export const serializeGallerySearchParams =
  createSerializer(gallerySearchParams);

/** The people to filter on: each once, at most MAX_FILTER_PEOPLE. */
export function normalizePersonFilter(personIds: number[]): number[] {
  return [...new Set(personIds)].slice(0, MAX_FILTER_PEOPLE);
}

/** True when the gallery shows only part of the photos. */
export function isGalleryFiltered(filters: GalleryFilters): boolean {
  return (
    filters.person.length > 0 ||
    filters.place !== null ||
    filters.decade !== null ||
    filters.chapter !== null ||
    filters.incomplete
  );
}

/** First and last day of a decade, to compare with a photo's date range. */
export function getDecadeRange(decade: number): {
  start: string;
  end: string;
} {
  return { start: `${decade}-01-01`, end: `${decade + 9}-12-31` };
}

/**
 * Every decade touched by the photos' dates, oldest first: from the decade
 * of the earliest start to the decade of the latest end.
 */
export function listDecades(
  earliest: string | null,
  latest: string | null,
): number[] {
  if (!earliest || !latest) return [];
  const first = Math.floor(Number(earliest.slice(0, 4)) / 10) * 10;
  const last = Math.floor(Number(latest.slice(0, 4)) / 10) * 10;
  const decades = [];
  for (let decade = first; decade <= last; decade += 10) decades.push(decade);
  return decades;
}
