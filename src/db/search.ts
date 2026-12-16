/**
 * LIKE pattern for "contains", with the wildcards (% and _) escaped so they
 * are searched as typed. Usage: ilike(places.name, containsPattern(q))
 */
export function containsPattern(value: string): string {
  return `%${value.replace(/[\\%_]/g, "\\$&")}%`;
}
