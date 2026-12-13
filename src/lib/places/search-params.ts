import {
  createLoader,
  createSerializer,
  parseAsInteger,
  parseAsString,
} from "nuqs/server";

// Search and pagination of the places list, kept in the URL (/places?q=lyon&page=2)
// so a filtered view can be shared or bookmarked. One definition, used by:
// - the page (server), to read the URL: loadPlacesSearchParams(searchParams);
// - the search box (client), to update it: useQueryStates(placesSearchParams);
// - the pagination links: serializePlacesSearchParams("/places", { page: 2 }).
// "nuqs/server" holds no server-only code: this file is safe on both sides.

export const placesSearchParams = {
  q: parseAsString.withDefault(""),
  page: parseAsInteger.withDefault(1),
};

export const loadPlacesSearchParams = createLoader(placesSearchParams);

// Default values are left out of the URL: page 1 gives "/places", not "/places?page=1".
export const serializePlacesSearchParams = createSerializer(placesSearchParams);
