import "server-only";

import { and, asc, count, eq, ilike, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { db, type Transaction } from "@/db";
import { inFrenchOrder } from "@/db/collation";
import { appearances } from "@/db/schema/appearances";
import { people } from "@/db/schema/people";
import { places } from "@/db/schema/places";
import { relationships } from "@/db/schema/relationships";
import { containsPattern } from "@/db/search";
import type { PersonStatus } from "@/lib/completion";
import { formatPlaceLabel } from "@/lib/places/options";

import type { PersonLinks } from "./format";
import { buildPersonOptions, type PersonOption } from "./options";

export const PEOPLE_PAGE_SIZE = 25;

// The same table joined twice needs two names.
const birthPlaces = alias(places, "birth_places");
const deathPlaces = alias(places, "death_places");

export async function listPeople({
  q,
  status,
  page,
}: {
  q: string;
  status: PersonStatus | null;
  page: number;
}) {
  const search = q.trim();
  const pattern = containsPattern(search);
  const where = and(
    search
      ? or(
          ilike(people.firstName, pattern),
          ilike(people.lastName, pattern),
          ilike(people.birthName, pattern),
          ilike(people.nickname, pattern),
          // "Jeanne Martin" typed in full.
          ilike(
            sql`concat_ws(' ', ${people.firstName}, ${people.lastName})`,
            pattern,
          ),
        )
      : undefined,
    status ? eq(people.status, status) : undefined,
  );
  const currentPage = Math.max(1, page);

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: people.id,
        firstName: people.firstName,
        lastName: people.lastName,
        birthName: people.birthName,
        nickname: people.nickname,
        sex: people.sex,
        birthDateStart: people.birthDateStart,
        birthDatePrecision: people.birthDatePrecision,
        birthPlaceName: birthPlaces.name,
        deathDateStart: people.deathDateStart,
        deathDatePrecision: people.deathDatePrecision,
        deathPlaceName: deathPlaces.name,
        completionScore: people.completionScore,
        status: people.status,
      })
      .from(people)
      .leftJoin(birthPlaces, eq(people.birthPlaceId, birthPlaces.id))
      .leftJoin(deathPlaces, eq(people.deathPlaceId, deathPlaces.id))
      .where(where)
      // By name (in use, else birth name), then first name; nameless last.
      .orderBy(
        sql`${inFrenchOrder(sql`coalesce(${people.lastName}, ${people.birthName})`)} nulls last`,
        inFrenchOrder(people.firstName),
        asc(people.id),
      )
      .limit(PEOPLE_PAGE_SIZE)
      .offset((currentPage - 1) * PEOPLE_PAGE_SIZE),
    db.select({ total: count() }).from(people).where(where),
  ]);

  return {
    people: rows,
    total,
    page: currentPage,
    pageCount: Math.max(1, Math.ceil(total / PEOPLE_PAGE_SIZE)),
  };
}

/** A person with the name and label of their birth and death places. */
export async function getPerson(id: number) {
  const [row] = await db
    .select({
      person: people,
      birthPlace: {
        id: birthPlaces.id,
        name: birthPlaces.name,
        city: birthPlaces.city,
      },
      deathPlace: {
        id: deathPlaces.id,
        name: deathPlaces.name,
        city: deathPlaces.city,
      },
    })
    .from(people)
    .leftJoin(birthPlaces, eq(people.birthPlaceId, birthPlaces.id))
    .leftJoin(deathPlaces, eq(people.deathPlaceId, deathPlaces.id))
    .where(eq(people.id, id));
  if (!row) return null;

  const withLabel = (place: typeof row.birthPlace) =>
    place ? { ...place, label: formatPlaceLabel(place) } : null;
  return {
    ...row.person,
    birthPlace: withLabel(row.birthPlace),
    deathPlace: withLabel(row.deathPlace),
  };
}

/** What is deleted along with a person (cascade). */
export async function getPersonLinks(
  id: number,
  client: Transaction | typeof db = db,
): Promise<PersonLinks> {
  const [[appearanceCount], [relationshipCount]] = await Promise.all([
    client
      .select({ value: count() })
      .from(appearances)
      .where(eq(appearances.personId, id)),
    client
      .select({ value: count() })
      .from(relationships)
      .where(
        or(eq(relationships.personAId, id), eq(relationships.personBId, id)),
      ),
  ]);
  return {
    appearances: appearanceCount.value,
    relationships: relationshipCount.value,
  };
}

/** Every person, as offered in a person field (sorted like the list). */
export async function listPersonOptions(
  client: Transaction | typeof db = db,
): Promise<PersonOption[]> {
  const rows = await client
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
    .orderBy(
      sql`${inFrenchOrder(sql`coalesce(${people.lastName}, ${people.birthName})`)} nulls last`,
      inFrenchOrder(people.firstName),
      asc(people.id),
    );
  return buildPersonOptions(rows);
}
