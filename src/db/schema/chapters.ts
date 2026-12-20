import { sql } from "drizzle-orm";
import {
  index,
  integer,
  pgTable,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// Chapters of the book (its "chemin de fer"), reordered by drag and drop.
export const chapters = pgTable(
  "chapters",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    title: text().notNull(),
    // `order` is a reserved SQL word.
    sortOrder: integer().notNull().default(0),
    description: text(),
  },
  (table) => [
    index("chapters_sort_order_idx").on(table.sortOrder),
    // Two chapters never share a title, whatever its case: reuse the existing
    // one instead. A unique index on an expression (lower(title)), since a
    // unique constraint only accepts plain columns.
    uniqueIndex("chapters_title_unique").on(sql`lower(${table.title})`),
  ],
);

export type Chapter = typeof chapters.$inferSelect;
export type NewChapter = typeof chapters.$inferInsert;
