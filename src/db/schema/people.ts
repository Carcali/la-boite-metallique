import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

import { datePrecision, personStatus, sex } from "./enums";
import { fuzzyDateChecks } from "./fuzzy-date";
import { photos } from "./photos";
import { places } from "./places";

export const people = pgTable(
  "people",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    firstName: text().notNull(),
    // Name in use (married name, for instance).
    lastName: text(),
    birthName: text(),
    // "Tata Jeanne", "Pépé"…
    nickname: text(),
    // Occupation, free text: "institutrice", "mineur puis cafetier"…
    job: text(),
    // Used to place the person in the family tree.
    sex: sex().notNull().default("unknown"),
    birthDateStart: date({ mode: "string" }),
    birthDateEnd: date({ mode: "string" }),
    birthDatePrecision: datePrecision(),
    birthPlaceId: integer().references(() => places.id, {
      onDelete: "restrict",
    }),
    // Empty when alive or unknown.
    deathDateStart: date({ mode: "string" }),
    deathDateEnd: date({ mode: "string" }),
    deathDatePrecision: datePrecision(),
    deathPlaceId: integer().references(() => places.id, {
      onDelete: "restrict",
    }),
    // Deleting the photo removes the portrait, not the person.
    portraitPhotoId: integer().references(() => photos.id, {
      onDelete: "set null",
    }),
    // Rich text (TipTap JSON).
    biography: jsonb().$type<Record<string, unknown>>(),
    // Internal notes: sources, doubts.
    notes: text(),
    // Both computed by src/lib/completion.ts on every write.
    status: personStatus().notNull().default("incomplete"),
    completionScore: integer().notNull().default(0),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("people_last_name_first_name_idx").on(
      table.lastName,
      table.firstName,
    ),
    index("people_birth_date_start_idx").on(table.birthDateStart),
    index("people_birth_place_id_idx").on(table.birthPlaceId),
    index("people_death_place_id_idx").on(table.deathPlaceId),
    index("people_portrait_photo_id_idx").on(table.portraitPhotoId),
    index("people_completion_score_idx").on(table.completionScore),
    check(
      "people_completion_score_range",
      sql`${table.completionScore} between 0 and 100`,
    ),
    ...fuzzyDateChecks(
      "people_birth_date",
      table.birthDateStart,
      table.birthDateEnd,
      table.birthDatePrecision,
    ),
    ...fuzzyDateChecks(
      "people_death_date",
      table.deathDateStart,
      table.deathDateEnd,
      table.deathDatePrecision,
    ),
  ],
);

export type Person = typeof people.$inferSelect;
export type NewPerson = typeof people.$inferInsert;
