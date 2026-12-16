// Places offered in a place field (birth place, photo place…): the person types,
// the browser suggests known places, and an unknown name creates a new place.

/** A known place, as offered in the suggestions. */
export type PlaceOption = { id: number; label: string };

type PlaceForLabel = { id: number; name: string; city: string | null };

/** "Église Saint-Nizier, Lyon"; just "Lyon" when the city repeats the name. */
export function formatPlaceLabel(place: Omit<PlaceForLabel, "id">): string {
  const city = place.city?.trim();
  return city && city.toLowerCase() !== place.name.trim().toLowerCase()
    ? `${place.name}, ${city}`
    : place.name;
}

/**
 * One option per place. Two places with the same label get their number
 * ("Mairie, Lyon (n° 12)"), so that each label points to one place only.
 */
export function buildPlaceOptions(places: PlaceForLabel[]): PlaceOption[] {
  const counts = new Map<string, number>();
  for (const place of places) {
    const key = normalizeLabel(formatPlaceLabel(place));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return places.map((place) => {
    const label = formatPlaceLabel(place);
    const isDuplicate = (counts.get(normalizeLabel(label)) ?? 0) > 1;
    return {
      id: place.id,
      label: isDuplicate ? `${label} (n° ${place.id})` : label,
    };
  });
}

/** Comparison key: case, surrounding spaces and repeated spaces are ignored. */
export function normalizeLabel(label: string): string {
  return label.trim().replace(/\s+/g, " ").toLocaleLowerCase("fr");
}

/** The place whose label is the typed text, or null for a new place. */
export function findPlaceOption(
  options: PlaceOption[],
  typed: string,
): PlaceOption | null {
  const key = normalizeLabel(typed);
  return options.find((option) => normalizeLabel(option.label) === key) ?? null;
}
