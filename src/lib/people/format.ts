import { formatFuzzyDate, type DatePrecision } from "@/lib/dates";

import type { Sex } from "./validation";

type NameParts = {
  firstName: string;
  lastName: string | null;
  birthName: string | null;
};

/** "Jeanne Martin": first name and name in use (or birth name if none). */
export function formatPersonName(person: NameParts): string {
  return [person.firstName, person.lastName ?? person.birthName]
    .filter(Boolean)
    .join(" ");
}

const BORN_LABELS: Record<Sex, string> = {
  female: "née",
  male: "né",
  unknown: "né·e",
};

/** "née Dupont" when the birth name differs from the name in use, else null. */
export function formatBirthName(
  person: NameParts & { sex: Sex },
): string | null {
  const { lastName, birthName } = person;
  if (!lastName || !birthName) return null;
  if (lastName.toLocaleLowerCase("fr") === birthName.toLocaleLowerCase("fr")) {
    return null;
  }
  return `${BORN_LABELS[person.sex]} ${birthName}`;
}

/** « Tata Jeanne », with French quotes; null without a nickname. */
export function formatNickname(nickname: string | null): string | null {
  return nickname ? `« ${nickname} »` : null;
}

/** What is deleted along with a person (cascade, docs/PROJET.md §3). */
export type PersonLinks = { appearances: number; relationships: number };

/** "3 apparitions sur des photos et 1 lien familial"; null without links. */
export function describePersonLinks(links: PersonLinks): string | null {
  const parts = [
    links.appearances > 0 &&
      `${links.appearances} apparition${links.appearances > 1 ? "s" : ""} sur des photos`,
    links.relationships > 0 &&
      `${links.relationships} lien${links.relationships > 1 ? "s" : ""} familia${links.relationships > 1 ? "ux" : "l"}`,
  ].filter((part): part is string => typeof part === "string");
  return parts.length > 0 ? parts.join(" et ") : null;
}

type LifeDates = {
  birthDateStart: string | null;
  birthDatePrecision: DatePrecision | null;
  deathDateStart: string | null;
  deathDatePrecision: DatePrecision | null;
};

/** "1932 – 2001", "1932" without a death date, "? – 2001"; null when neither is known. */
export function formatLifespan(person: LifeDates): string | null {
  const birth = formatFuzzyDate({
    start: person.birthDateStart,
    precision: person.birthDatePrecision,
  });
  const death = formatFuzzyDate({
    start: person.deathDateStart,
    precision: person.deathDatePrecision,
  });
  if (!birth && !death) return null;
  if (!death) return birth;
  return `${birth ?? "?"} – ${death}`;
}
