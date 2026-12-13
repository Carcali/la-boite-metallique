import { sql } from "drizzle-orm";
import {
  check,
  doublePrecision,
  index,
  integer,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const places = pgTable(
  "places",
  {
    // Auto-incremented integer, the SQL-standard form of `serial`.
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    name: text().notNull(),
    city: text(),
    country: text(),
    latitude: doublePrecision(),
    longitude: doublePrecision(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("places_name_idx").on(table.name),
    check("places_latitude_range", sql`${table.latitude} between -90 and 90`),
    check(
      "places_longitude_range",
      sql`${table.longitude} between -180 and 180`,
    ),
    // A position needs both coordinates.
    check(
      "places_coordinates_complete",
      sql`(${table.latitude} is null) = (${table.longitude} is null)`,
    ),
  ],
);

export type Place = typeof places.$inferSelect;
export type NewPlace = typeof places.$inferInsert;
