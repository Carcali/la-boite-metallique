// People offered in a person field (a parent, a partner…): the user types,
// the browser suggests the existing records, and the server finds the person
// back from the chosen label.

import { formatFuzzyDate, type DatePrecision } from "@/lib/dates";
import { buildUniqueOptions, findOption, type LabelOption } from "@/lib/labels";

import { formatBirthName, formatPersonName } from "./format";
import type { Sex } from "./validation";

export type PersonOption = LabelOption;

type PersonForLabel = {
  id: number;
  firstName: string;
  lastName: string | null;
  birthName: string | null;
  sex: Sex;
  birthDateStart: string | null;
  birthDatePrecision: DatePrecision | null;
};

/**
 * "Jeanne Martin (née Dupont, 1932)": the name, then what tells two people of
 * the same name apart (birth name, birth date), when known.
 */
export function formatPersonLabel(person: Omit<PersonForLabel, "id">): string {
  const details = [
    formatBirthName(person),
    formatFuzzyDate({
      start: person.birthDateStart,
      precision: person.birthDatePrecision,
    }),
  ].filter(Boolean);
  const name = formatPersonName(person);
  return details.length > 0 ? `${name} (${details.join(", ")})` : name;
}

/** One option per person; namesakes get their number ("(n° 12)"). */
export function buildPersonOptions(people: PersonForLabel[]): PersonOption[] {
  return buildUniqueOptions(people, formatPersonLabel);
}

/** The person whose label is the typed text, or null. */
export function findPersonOption(
  options: PersonOption[],
  typed: string,
): PersonOption | null {
  return findOption(options, typed);
}
