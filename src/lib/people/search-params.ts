import {
  createLoader,
  createSerializer,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs/server";

import { personStatus } from "@/db/schema/enums";

// Search, status filter and pagination of the people list, kept in the URL
// (/people?q=martin&status=incomplete&page=2). See places/search-params.ts.

export const peopleSearchParams = {
  q: parseAsString.withDefault(""),
  // null: every person.
  status: parseAsStringLiteral(personStatus.enumValues),
  page: parseAsInteger.withDefault(1),
};

export const loadPeopleSearchParams = createLoader(peopleSearchParams);

export const serializePeopleSearchParams = createSerializer(peopleSearchParams);
