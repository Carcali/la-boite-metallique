import { sql } from "drizzle-orm";
import { check, type AnyPgColumn } from "drizzle-orm/pg-core";

// Database rules shared by every fuzzy date trio (<prefix>_start, <prefix>_end,
// <prefix>_precision, see docs/PROJET.md §4). Columns use the `date` type in
// "string" mode ("1958-06-12"): a JavaScript Date carries a time and a time
// zone, which could shift a day once converted to UTC.
export function fuzzyDateChecks(
  name: string,
  start: AnyPgColumn,
  end: AnyPgColumn,
  precision: AnyPgColumn,
) {
  return [
    // All three set, or none: a date is either known (even roughly) or not.
    check(
      `${name}_complete`,
      sql`(${start} is null and ${end} is null and ${precision} is null)
        or (${start} is not null and ${end} is not null and ${precision} is not null)`,
    ),
    check(`${name}_ordered`, sql`${start} <= ${end}`),
  ];
}
