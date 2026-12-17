// PostgreSQL error codes: https://www.postgresql.org/docs/current/errcodes-appendix.html
const FOREIGN_KEY_VIOLATION = "23503";

/** PostgreSQL error code of an error, looking through Drizzle's wrapper. */
function getPostgresCode(error: unknown): string | undefined {
  // Drizzle wraps the driver's error: the code is on error.cause.
  for (let current = error; current instanceof Error; current = current.cause) {
    if ("code" in current && typeof current.code === "string") {
      return current.code;
    }
  }
  return undefined;
}

/**
 * True when a row could not be deleted because other rows still point to it
 * (a foreign key with onDelete: "restrict").
 */
export function isForeignKeyViolation(error: unknown): boolean {
  return getPostgresCode(error) === FOREIGN_KEY_VIOLATION;
}

const UNIQUE_VIOLATION = "23505";

/** True when a row could not be saved because it already exists (unique constraint). */
export function isUniqueViolation(error: unknown): boolean {
  return getPostgresCode(error) === UNIQUE_VIOLATION;
}
