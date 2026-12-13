import "server-only";

import { asc, count, eq, ilike, or } from "drizzle-orm";

import { db } from "@/db";
import { inFrenchOrder } from "@/db/collation";
import { people } from "@/db/schema/people";
import { photos } from "@/db/schema/photos";
import { places, type Place } from "@/db/schema/places";

import type { PlaceUsage } from "./usage";

export const PLACES_PAGE_SIZE = 25;

/** Escapes the LIKE wildcards (% and _) so they are searched as typed. */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

export async function listPlaces({ q, page }: { q: string; page: number }) {
  const search = q.trim();
  const pattern = `%${escapeLike(search)}%`;
  // ilike: case-insensitive LIKE ("lyon" finds "Lyon").
  const where = search
    ? or(
        ilike(places.name, pattern),
        ilike(places.city, pattern),
        ilike(places.country, pattern),
      )
    : undefined;
  const currentPage = Math.max(1, page);

  // Both queries run at the same time.
  const [rows, [{ total }]] = await Promise.all([
    db
      .select()
      .from(places)
      .where(where)
      .orderBy(inFrenchOrder(places.name), asc(places.id))
      .limit(PLACES_PAGE_SIZE)
      .offset((currentPage - 1) * PLACES_PAGE_SIZE),
    db.select({ total: count() }).from(places).where(where),
  ]);

  return {
    places: rows,
    total,
    page: currentPage,
    pageCount: Math.max(1, Math.ceil(total / PLACES_PAGE_SIZE)),
  };
}

export async function getPlace(id: number): Promise<Place | null> {
  const [place] = await db.select().from(places).where(eq(places.id, id));
  return place ?? null;
}

export async function getPlaceUsage(id: number): Promise<PlaceUsage> {
  const [[photoCount], [birthCount], [deathCount]] = await Promise.all([
    db.select({ value: count() }).from(photos).where(eq(photos.placeId, id)),
    db
      .select({ value: count() })
      .from(people)
      .where(eq(people.birthPlaceId, id)),
    db
      .select({ value: count() })
      .from(people)
      .where(eq(people.deathPlaceId, id)),
  ]);
  return {
    photos: photoCount.value,
    births: birthCount.value,
    deaths: deathCount.value,
  };
}
