import { z } from "zod";

// Validation shared by every entity.

/** Largest value of a PostgreSQL `integer` column. */
const MAX_INTEGER = 2_147_483_647;

/** Identifier of a row: also checks ids bound to Server Actions with .bind(). */
export const idSchema = z.number().int().positive().max(MAX_INTEGER);

/** Reads an id from a route segment ("12"); null when it is not a valid id. */
export function parseId(value: string): number | null {
  if (!/^\d+$/.test(value)) return null;
  const result = idSchema.safeParse(Number(value));
  return result.success ? result.data : null;
}

/** Optional text field: trimmed, and an empty field becomes null. */
export function optionalText(label: string, maxLength: number) {
  return z
    .string()
    .trim()
    .max(maxLength, `${label} : ${maxLength} caractères maximum.`)
    .transform((value) => (value === "" ? null : value));
}

/** Reads a form field as a string ("" when it is missing). */
export function readText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}
