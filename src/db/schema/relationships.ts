import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgTable,
  unique,
} from "drizzle-orm/pg-core";

import { datePrecision, relationshipType } from "./enums";
import { fuzzyDateChecks } from "./fuzzy-date";
import { people } from "./people";

// Family links between two people. Only direct links are stored: siblings,
// grandparents and cousins are deduced from them.
//   parent_of: person A is a parent of person B.
//   union:     A and B are (or were) a couple; dates are the marriage and
//              separation. Stored with the smaller id in A, so that a union
//              cannot be saved twice as A–B and B–A.
export const relationships = pgTable(
  "relationships",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    personAId: integer()
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    personBId: integer()
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    type: relationshipType().notNull(),
    dateStart: date({ mode: "string" }),
    dateEnd: date({ mode: "string" }),
    datePrecision: datePrecision(),
  },
  (table) => [
    unique("relationships_people_type_unique").on(
      table.personAId,
      table.personBId,
      table.type,
    ),
    // The unique constraint indexes person_a_id first; this one serves
    // lookups from person B (a person's parents, for instance).
    index("relationships_person_b_id_idx").on(table.personBId),
    check(
      "relationships_distinct_people",
      sql`${table.personAId} <> ${table.personBId}`,
    ),
    check(
      "relationships_union_ordered",
      sql`${table.type} <> 'union' or ${table.personAId} < ${table.personBId}`,
    ),
    ...fuzzyDateChecks(
      "relationships_date",
      table.dateStart,
      table.dateEnd,
      table.datePrecision,
    ),
  ],
);

export type Relationship = typeof relationships.$inferSelect;
export type NewRelationship = typeof relationships.$inferInsert;
