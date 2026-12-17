// A person's close family, as shown on their page: the stored links (parents,
// unions, children) and the siblings deduced from the parents.

import type { DatePrecision, StoredFuzzyDate } from "@/lib/dates";
import { formatPersonName } from "@/lib/people/format";
import type { Sex } from "@/lib/people/validation";

import type { RelationshipType } from "./rules";

/** What is shown of a relative. */
export type Relative = {
  id: number;
  firstName: string;
  lastName: string | null;
  birthName: string | null;
  sex: Sex;
  birthDateStart: string | null;
  birthDatePrecision: DatePrecision | null;
  deathDateStart: string | null;
  deathDatePrecision: DatePrecision | null;
};

/** A stored link of the person, with the other person of the link. */
export type FamilyLink = {
  relationshipId: number;
  type: RelationshipType;
  personAId: number;
  personBId: number;
  dateStart: string | null;
  datePrecision: DatePrecision | null;
  relative: Relative;
};

/** A child of one of the person's parents (the person excluded). */
export type SiblingRow = { parentId: number; sibling: Relative };

export type Family = {
  parents: { relationshipId: number; person: Relative }[];
  unions: { relationshipId: number; person: Relative; date: StoredFuzzyDate }[];
  children: { relationshipId: number; person: Relative }[];
  /**
   * Siblings and the parents they share with the person. With one shared
   * parent only, they may be half-siblings, or the other parent may be
   * missing: the page names the shared parent rather than guess.
   */
  siblings: { person: Relative; sharedParentIds: number[] }[];
};

/** Oldest first; unknown birth dates last, then by name. */
function byBirth(a: Relative, b: Relative): number {
  if (a.birthDateStart !== b.birthDateStart) {
    if (a.birthDateStart === null) return 1;
    if (b.birthDateStart === null) return -1;
    return a.birthDateStart < b.birthDateStart ? -1 : 1;
  }
  return formatPersonName(a).localeCompare(formatPersonName(b), "fr");
}

export function buildFamily(
  personId: number,
  links: FamilyLink[],
  siblingRows: SiblingRow[],
): Family {
  const parents = links
    .filter((link) => link.type === "parent_of" && link.personBId === personId)
    .map((link) => ({
      relationshipId: link.relationshipId,
      person: link.relative,
    }))
    .sort((a, b) => byBirth(a.person, b.person));

  const children = links
    .filter((link) => link.type === "parent_of" && link.personAId === personId)
    .map((link) => ({
      relationshipId: link.relationshipId,
      person: link.relative,
    }))
    .sort((a, b) => byBirth(a.person, b.person));

  // By date of the union; undated unions last.
  const unions = links
    .filter((link) => link.type === "union")
    .map((link) => ({
      relationshipId: link.relationshipId,
      person: link.relative,
      date: { start: link.dateStart, precision: link.datePrecision },
    }))
    .sort((a, b) => {
      if (a.date.start === b.date.start) return byBirth(a.person, b.person);
      if (a.date.start === null) return 1;
      if (b.date.start === null) return -1;
      return a.date.start < b.date.start ? -1 : 1;
    });

  const siblingsById = new Map<
    number,
    { person: Relative; sharedParentIds: number[] }
  >();
  for (const { parentId, sibling } of siblingRows) {
    if (sibling.id === personId) continue;
    const entry = siblingsById.get(sibling.id) ?? {
      person: sibling,
      sharedParentIds: [],
    };
    if (!entry.sharedParentIds.includes(parentId)) {
      entry.sharedParentIds.push(parentId);
    }
    siblingsById.set(sibling.id, entry);
  }
  const siblings = [...siblingsById.values()].sort((a, b) =>
    byBirth(a.person, b.person),
  );

  return { parents, unions, children, siblings };
}
