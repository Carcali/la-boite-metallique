// Places offered in a place field (birth place, photo place…): the person types,
// the browser suggests known places, and an unknown name creates a new place.

import { buildUniqueOptions, findOption, type LabelOption } from "@/lib/labels";

/** A known place, as offered in the suggestions. */
export type PlaceOption = LabelOption;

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
  return buildUniqueOptions(places, formatPlaceLabel);
}

/** The place whose label is the typed text, or null for a new place. */
export function findPlaceOption(
  options: PlaceOption[],
  typed: string,
): PlaceOption | null {
  return findOption(options, typed);
}
