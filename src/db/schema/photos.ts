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

import { users } from "./auth";
import { chapters } from "./chapters";
import { datePrecision } from "./enums";
import { fuzzyDateChecks } from "./fuzzy-date";
import { places } from "./places";

export const photos = pgTable(
  "photos",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    // Optional: it counts in the completion score. Until it is set, the UI
    // shows the original file name.
    title: text(),
    // The scan's file name tells photos apart at import: a second file with
    // the same name is refused (rename it first if it is another scan).
    originalFilename: text()
      .notNull()
      .unique("photos_original_filename_unique"),
    // R2 object keys (originals/<uuid>.<ext>): front scan, and back scan with
    // handwritten notes if any.
    frontKey: text().notNull().unique("photos_front_key_unique"),
    backKey: text().unique("photos_back_key_unique"),
    width: integer().notNull(),
    height: integer().notNull(),
    dateStart: date({ mode: "string" }),
    dateEnd: date({ mode: "string" }),
    datePrecision: datePrecision(),
    // Short caption, used in the book.
    caption: text(),
    // Rich text (TipTap JSON).
    story: jsonb().$type<Record<string, unknown>>(),
    // A place used by photos cannot be deleted (the app shows how many).
    placeId: integer().references(() => places.id, { onDelete: "restrict" }),
    // Deleting a chapter puts its photos back to "no chapter".
    chapterId: integer().references(() => chapters.id, {
      onDelete: "set null",
    }),
    // Computed by src/lib/completion.ts on every write (0 to 100).
    completionScore: integer().notNull().default(0),
    // Accounts are disabled, never deleted, so that this history stays.
    createdBy: text()
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("photos_date_start_idx").on(table.dateStart),
    index("photos_place_id_idx").on(table.placeId),
    index("photos_chapter_id_idx").on(table.chapterId),
    index("photos_completion_score_idx").on(table.completionScore),
    index("photos_created_by_idx").on(table.createdBy),
    check(
      "photos_dimensions_positive",
      sql`${table.width} > 0 and ${table.height} > 0`,
    ),
    check(
      "photos_completion_score_range",
      sql`${table.completionScore} between 0 and 100`,
    ),
    ...fuzzyDateChecks(
      "photos_date",
      table.dateStart,
      table.dateEnd,
      table.datePrecision,
    ),
  ],
);

export type Photo = typeof photos.$inferSelect;
export type NewPhoto = typeof photos.$inferInsert;
