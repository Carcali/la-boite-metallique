/** Where a place is used. A used place cannot be deleted (docs/PROJET.md, §3). */
export type PlaceUsage = {
  photos: number;
  births: number;
  deaths: number;
};

export function countPlaceUsage(usage: PlaceUsage): number {
  return usage.photos + usage.births + usage.deaths;
}

/** "12 photos, 1 naissance et 3 décès"; null when the place is not used. */
export function describePlaceUsage(usage: PlaceUsage): string | null {
  const parts = [
    usage.photos > 0 && `${usage.photos} photo${usage.photos > 1 ? "s" : ""}`,
    usage.births > 0 &&
      `${usage.births} naissance${usage.births > 1 ? "s" : ""}`,
    usage.deaths > 0 && `${usage.deaths} décès`,
  ].filter((part): part is string => typeof part === "string");

  if (parts.length === 0) return null;
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(", ")} et ${parts.at(-1)}`;
}
