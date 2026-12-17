import "server-only";

import type { Transaction } from "@/db";
import { places } from "@/db/schema/places";
import { normalizeLabel } from "@/lib/labels";

import { buildPlaceOptions, findPlaceOption } from "./options";

/**
 * Turns the texts typed in place fields into place ids, inside the caller's
 * transaction: a known label gives its place, an unknown name creates a place
 * (name only, to be completed on its page). The same new name typed twice
 * creates one place. Null stays null.
 */
export async function resolvePlaceIds(
  tx: Transaction,
  typedNames: (string | null)[],
): Promise<(number | null)[]> {
  const rows = await tx
    .select({ id: places.id, name: places.name, city: places.city })
    .from(places);
  const options = buildPlaceOptions(rows);
  const created = new Map<string, number>();
  const ids: (number | null)[] = [];

  for (const typed of typedNames) {
    if (typed === null) {
      ids.push(null);
      continue;
    }
    const known = findPlaceOption(options, typed);
    const key = normalizeLabel(typed);
    let id = known?.id ?? created.get(key);
    if (id === undefined) {
      const [place] = await tx
        .insert(places)
        .values({ name: typed })
        .returning({ id: places.id });
      id = place.id;
      created.set(key, id);
    }
    ids.push(id);
  }

  return ids;
}
