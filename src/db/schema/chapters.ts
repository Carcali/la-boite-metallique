import { index, integer, pgTable, text } from "drizzle-orm/pg-core";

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
  (table) => [index("chapters_sort_order_idx").on(table.sortOrder)],
);

export type Chapter = typeof chapters.$inferSelect;
export type NewChapter = typeof chapters.$inferInsert;
