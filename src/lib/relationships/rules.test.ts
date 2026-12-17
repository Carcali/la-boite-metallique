import { describe, expect, it } from "vitest";

import {
  checkRelationship,
  toRelationshipPair,
  type RelationshipCheck,
  type RelationshipPair,
} from "./rules";

describe("toRelationshipPair", () => {
  it("stores a parent as A, the child as B", () => {
    expect(toRelationshipPair("parent", 10, 3)).toEqual({
      personAId: 3,
      personBId: 10,
      type: "parent_of",
    });
    expect(toRelationshipPair("child", 10, 3)).toEqual({
      personAId: 10,
      personBId: 3,
      type: "parent_of",
    });
  });

  it("stores a union with the smaller id in A", () => {
    const expected = { personAId: 3, personBId: 10, type: "union" };
    expect(toRelationshipPair("union", 10, 3)).toEqual(expected);
    expect(toRelationshipPair("union", 3, 10)).toEqual(expected);
  });
});

describe("checkRelationship", () => {
  const parentOf = (a: number, b: number): RelationshipPair => ({
    personAId: a,
    personBId: b,
    type: "parent_of",
  });
  const union = (a: number, b: number): RelationshipPair => ({
    personAId: a,
    personBId: b,
    type: "union",
  });
  // Person 1 is added as a parent of person 2, with nothing else known.
  const base: RelationshipCheck = {
    pair: parentOf(1, 2),
    linksBetween: [],
    childParentCount: 0,
    parentAncestorIds: [],
    parentBirth: null,
    childBirth: null,
  };
  const check = (changes: Partial<RelationshipCheck>) =>
    checkRelationship({ ...base, ...changes });

  it("accepts a new link", () => {
    expect(check({})).toBeNull();
    expect(check({ pair: union(1, 2) })).toBeNull();
  });

  it("refuses a link with oneself", () => {
    expect(check({ pair: parentOf(1, 1) })).toBe(
      "Une personne ne peut pas être liée à elle-même.",
    );
  });

  it("refuses a link that already exists", () => {
    expect(check({ linksBetween: [parentOf(1, 2)] })).toBe(
      "Ce lien existe déjà.",
    );
  });

  it("refuses a union between a parent and their child", () => {
    expect(
      check({ pair: union(1, 2), linksBetween: [parentOf(2, 1)] }),
    ).toMatch(/le parent de l’autre/);
  });

  it("refuses a parent link within a union", () => {
    expect(check({ linksBetween: [union(1, 2)] })).toMatch(/forment une union/);
  });

  it("refuses a link that makes someone their own ancestor", () => {
    // 2 is already the grandparent of 1.
    expect(check({ parentAncestorIds: [5, 2] })).toBe(
      "Impossible : l’enfant est déjà un ancêtre du parent.",
    );
    // The reverse link (2 parent of 1) is caught the same way.
    expect(
      check({ linksBetween: [parentOf(2, 1)], parentAncestorIds: [2] }),
    ).toMatch(/ancêtre/);
  });

  it("refuses a third parent", () => {
    expect(check({ childParentCount: 1 })).toBeNull();
    expect(check({ childParentCount: 2 })).toBe("L’enfant a déjà 2 parents.");
  });

  it("refuses a parent born after the child", () => {
    expect(
      check({
        parentBirth: { start: "1960-01-01", end: "1960-12-31" },
        childBirth: { start: "1955-03-04", end: "1955-03-04" },
      }),
    ).toBe("Le parent ne peut pas être né après l’enfant.");
  });

  it("accepts overlapping fuzzy birth dates", () => {
    // Parent born in the 1950s, child in 1955: possible on paper.
    expect(
      check({
        parentBirth: { start: "1950-01-01", end: "1959-12-31" },
        childBirth: { start: "1955-01-01", end: "1955-12-31" },
      }),
    ).toBeNull();
  });
});
