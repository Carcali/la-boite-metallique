// Rules of family links, as pure functions: the action loads what they need
// from the database, then asks them whether the new link is allowed.

import type { RelativeKind } from "./validation";

export type RelationshipType = "parent_of" | "union";

/** A link as stored: parent_of means "A is a parent of B". */
export type RelationshipPair = {
  personAId: number;
  personBId: number;
  type: RelationshipType;
};

/**
 * The link to store when `relativeId` is added to `personId`'s page as a
 * parent, a child or a partner. A union always has the smaller id in A
 * (database constraint relationships_union_ordered).
 */
export function toRelationshipPair(
  kind: RelativeKind,
  personId: number,
  relativeId: number,
): RelationshipPair {
  switch (kind) {
    case "parent":
      return { personAId: relativeId, personBId: personId, type: "parent_of" };
    case "child":
      return { personAId: personId, personBId: relativeId, type: "parent_of" };
    case "union":
      return {
        personAId: Math.min(personId, relativeId),
        personBId: Math.max(personId, relativeId),
        type: "union",
      };
  }
}

/** Most people have two parents; more are refused (adoption: not handled yet). */
export const MAX_PARENTS = 2;

type BirthRange = { start: string; end: string } | null;

export type RelationshipCheck = {
  pair: RelationshipPair;
  /** Links already stored between the two people, in either direction. */
  linksBetween: RelationshipPair[];
  /** parent_of only: number of parents the child already has. */
  childParentCount: number;
  /** parent_of only: ids of the parent's ancestors (parents, grandparents…). */
  parentAncestorIds: number[];
  /** parent_of only: birth dates as ranges (fuzzy dates), when known. */
  parentBirth: BirthRange;
  childBirth: BirthRange;
};

/** Why the link is refused, in French; null when it is allowed. */
export function checkRelationship(check: RelationshipCheck): string | null {
  const { pair, linksBetween } = check;

  if (pair.personAId === pair.personBId) {
    return "Une personne ne peut pas être liée à elle-même.";
  }
  if (
    linksBetween.some(
      (link) =>
        link.type === pair.type &&
        link.personAId === pair.personAId &&
        link.personBId === pair.personBId,
    )
  ) {
    return "Ce lien existe déjà.";
  }

  if (pair.type === "union") {
    if (linksBetween.some((link) => link.type === "parent_of")) {
      return "L’une de ces personnes est le parent de l’autre : elles ne peuvent pas former une union.";
    }
    return null;
  }

  if (linksBetween.some((link) => link.type === "union")) {
    return "Ces deux personnes forment une union : l’une ne peut pas être le parent de l’autre.";
  }
  // The child is already above the parent in the family: the link would make
  // someone their own ancestor.
  if (check.parentAncestorIds.includes(pair.personBId)) {
    return "Impossible : l’enfant est déjà un ancêtre du parent.";
  }
  if (check.childParentCount >= MAX_PARENTS) {
    return `L’enfant a déjà ${MAX_PARENTS} parents.`;
  }
  // Fuzzy dates are ranges: refused only when the parent's whole birth range
  // comes after the child's.
  if (
    check.parentBirth &&
    check.childBirth &&
    check.parentBirth.start > check.childBirth.end
  ) {
    return "Le parent ne peut pas être né après l’enfant.";
  }
  return null;
}
