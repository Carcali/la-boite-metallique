import "server-only";

import { and, asc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { inFrenchOrder } from "@/db/collation";
import { appearances } from "@/db/schema/appearances";
import { people } from "@/db/schema/people";
import { formatPersonName } from "@/lib/people/format";

/** The people identified on a photo, sorted by name like the people list. */
export async function listPhotoAppearances(photoId: number) {
  const rows = await db
    .select({
      personId: people.id,
      firstName: people.firstName,
      lastName: people.lastName,
      birthName: people.birthName,
      portraitPhotoId: people.portraitPhotoId,
      position: appearances.position,
      certainty: appearances.certainty,
    })
    .from(appearances)
    .innerJoin(people, eq(appearances.personId, people.id))
    .where(eq(appearances.photoId, photoId))
    .orderBy(
      sql`${inFrenchOrder(sql`coalesce(${people.lastName}, ${people.birthName})`)} nulls last`,
      inFrenchOrder(people.firstName),
      asc(people.id),
    );
  return rows.map((row) => ({
    personId: row.personId,
    name: formatPersonName(row),
    position: row.position,
    certainty: row.certainty,
    /** This photo is the person's portrait: removing them takes it away. */
    isPortrait: row.portraitPhotoId === photoId,
  }));
}

export type PhotoAppearance = Awaited<
  ReturnType<typeof listPhotoAppearances>
>[number];

/** One person on one photo, with their name; null when not identified there. */
export async function getAppearance(photoId: number, personId: number) {
  const [row] = await db
    .select({
      firstName: people.firstName,
      lastName: people.lastName,
      birthName: people.birthName,
      position: appearances.position,
      certainty: appearances.certainty,
    })
    .from(appearances)
    .innerJoin(people, eq(appearances.personId, people.id))
    .where(
      and(eq(appearances.photoId, photoId), eq(appearances.personId, personId)),
    );
  if (!row) return null;
  return {
    name: formatPersonName(row),
    position: row.position,
    certainty: row.certainty,
  };
}
