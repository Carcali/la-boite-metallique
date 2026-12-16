import { sql, type AnyColumn, type SQL } from "drizzle-orm";

/**
 * Sorts text in French alphabetical order: "Annecy, Évian, Èze, Zurich".
 * The database's default order (Alpine image) puts accented letters after "Z".
 * Usage: .orderBy(inFrenchOrder(places.name))
 */
export function inFrenchOrder(expression: AnyColumn | SQL) {
  return sql`${expression} collate "fr-x-icu"`;
}
