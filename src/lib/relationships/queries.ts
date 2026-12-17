import "server-only";

import { and, count, eq, inArray, ne, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { db, type Transaction } from "@/db";
import { people } from "@/db/schema/people";
import { relationships } from "@/db/schema/relationships";

import { buildFamily, type Family } from "./family";
import type { RelationshipPair } from "./rules";

type Client = Transaction | typeof db;

/** The columns shown of a relative (see Relative in family.ts). */
const relativeColumns = {
  id: people.id,
  firstName: people.firstName,
  lastName: people.lastName,
  birthName: people.birthName,
  sex: people.sex,
  birthDateStart: people.birthDateStart,
  birthDatePrecision: people.birthDatePrecision,
  deathDateStart: people.deathDateStart,
  deathDatePrecision: people.deathDatePrecision,
};

/** Parents, unions, children and siblings of a person. */
export async function getFamily(personId: number): Promise<Family> {
  // The relative is the other person of the link.
  const otherPersonId = sql`case when ${relationships.personAId} = ${personId}
    then ${relationships.personBId} else ${relationships.personAId} end`;

  // Siblings: the other children of the person's parents.
  const toPerson = alias(relationships, "to_person");
  const toSibling = alias(relationships, "to_sibling");

  const [links, siblingRows] = await Promise.all([
    db
      .select({
        relationshipId: relationships.id,
        type: relationships.type,
        personAId: relationships.personAId,
        personBId: relationships.personBId,
        dateStart: relationships.dateStart,
        datePrecision: relationships.datePrecision,
        relative: relativeColumns,
      })
      .from(relationships)
      .innerJoin(people, eq(people.id, otherPersonId))
      .where(
        or(
          eq(relationships.personAId, personId),
          eq(relationships.personBId, personId),
        ),
      ),
    db
      .select({ parentId: toPerson.personAId, sibling: relativeColumns })
      .from(toPerson)
      .innerJoin(
        toSibling,
        and(
          eq(toSibling.personAId, toPerson.personAId),
          eq(toSibling.type, "parent_of"),
          ne(toSibling.personBId, personId),
        ),
      )
      .innerJoin(people, eq(people.id, toSibling.personBId))
      .where(
        and(eq(toPerson.type, "parent_of"), eq(toPerson.personBId, personId)),
      ),
  ]);

  return buildFamily(personId, links, siblingRows);
}

/** A link, or null (union edit page). */
export async function getRelationship(id: number) {
  const [relationship] = await db
    .select()
    .from(relationships)
    .where(eq(relationships.id, id));
  return relationship ?? null;
}

// --- Checks before saving a link (inside the action's transaction) ----------

/** Links already stored between two people, in either direction. */
export async function listLinksBetween(
  client: Client,
  firstId: number,
  secondId: number,
): Promise<RelationshipPair[]> {
  return client
    .select({
      personAId: relationships.personAId,
      personBId: relationships.personBId,
      type: relationships.type,
    })
    .from(relationships)
    .where(
      or(
        and(
          eq(relationships.personAId, firstId),
          eq(relationships.personBId, secondId),
        ),
        and(
          eq(relationships.personAId, secondId),
          eq(relationships.personBId, firstId),
        ),
      ),
    );
}

export async function countParents(
  client: Client,
  childId: number,
): Promise<number> {
  const [row] = await client
    .select({ value: count() })
    .from(relationships)
    .where(
      and(
        eq(relationships.type, "parent_of"),
        eq(relationships.personBId, childId),
      ),
    );
  return row.value;
}

/**
 * Parents, grandparents… of a person, with a recursive query: it starts from
 * the person's parents, then adds the parents of every row found, until none
 * is left. UNION (not UNION ALL) drops repeated rows, so it always ends.
 */
export async function listAncestorIds(
  client: Client,
  personId: number,
): Promise<number[]> {
  const rows = await client.execute<{ id: number }>(sql`
    with recursive ancestors(id) as (
      select ${relationships.personAId} from ${relationships}
      where ${relationships.type} = 'parent_of'
        and ${relationships.personBId} = ${personId}
      union
      select r.person_a_id from ${relationships} r
      join ancestors a on r.person_b_id = a.id
      where r.type = 'parent_of'
    )
    select id from ancestors
  `);
  return rows.map((row) => row.id);
}

/** Birth dates of some people, as ranges, by id (absent when unknown). */
export async function getBirthRanges(
  client: Client,
  ids: number[],
): Promise<Map<number, { start: string; end: string }>> {
  const rows = await client
    .select({
      id: people.id,
      start: people.birthDateStart,
      end: people.birthDateEnd,
    })
    .from(people)
    .where(inArray(people.id, ids));
  const ranges = new Map<number, { start: string; end: string }>();
  for (const row of rows) {
    if (row.start && row.end)
      ranges.set(row.id, { start: row.start, end: row.end });
  }
  return ranges;
}
