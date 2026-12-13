import { index, integer, pgTable, primaryKey, text } from "drizzle-orm/pg-core";

import { certainty } from "./enums";
import { people } from "./people";
import { photos } from "./photos";

// Who is on which photo (many-to-many association between photos and people).
export const appearances = pgTable(
  "appearances",
  {
    photoId: integer()
      .notNull()
      .references(() => photos.id, { onDelete: "cascade" }),
    personId: integer()
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    // Free text, e.g. "2e à gauche, rang du haut".
    position: text(),
    certainty: certainty().notNull().default("certain"),
  },
  (table) => [
    // A person appears at most once on a given photo.
    primaryKey({ columns: [table.photoId, table.personId] }),
    // The primary key already indexes photo_id first; this one serves
    // "every photo of a person".
    index("appearances_person_id_idx").on(table.personId),
  ],
);

export type Appearance = typeof appearances.$inferSelect;
export type NewAppearance = typeof appearances.$inferInsert;
