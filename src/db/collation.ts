import { sql, type AnyColumn } from "drizzle-orm";

/**
 * Sorts text in French alphabetical order: "Annecy, Évian, Èze, Zurich".
 * The database's default order (Alpine image) puts accented letters after "Z".
 * Usage: .orderBy(inFrenchOrder(places.name))
 */
export function inFrenchOrder(column: AnyColumn) {
  return sql`${column} collate "fr-x-icu"`;
}
