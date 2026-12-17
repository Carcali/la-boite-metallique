import { describe, expect, it } from "vitest";

import { buildFamily, type FamilyLink, type Relative } from "./family";

function relative(
  id: number,
  firstName: string,
  birthDateStart: string | null = null,
): Relative {
  return {
    id,
    firstName,
    lastName: "Martin",
    birthName: null,
    sex: "unknown",
    birthDateStart,
    birthDatePrecision: birthDateStart ? "year" : null,
    deathDateStart: null,
    deathDatePrecision: null,
  };
}

function link(
  relationshipId: number,
  type: FamilyLink["type"],
  personAId: number,
  personBId: number,
  other: Relative,
  dateStart: string | null = null,
): FamilyLink {
  return {
    relationshipId,
    type,
    personAId,
    personBId,
    dateStart,
    datePrecision: dateStart ? "year" : null,
    relative: other,
  };
}

// The person is number 1.
const mother = relative(2, "Jeanne", "1930-01-01");
const father = relative(3, "Pierre", "1928-01-01");
const firstPartner = relative(4, "Louise");
const secondPartner = relative(5, "Anne");
const olderChild = relative(6, "Paul", "1975-01-01");
const youngerChild = relative(7, "Marie", "1980-01-01");
const undatedChild = relative(8, "Luc");

describe("buildFamily", () => {
  const family = buildFamily(
    1,
    [
      link(10, "parent_of", 2, 1, mother),
      link(11, "parent_of", 3, 1, father),
      link(12, "union", 1, 5, secondPartner, "1990-01-01"),
      link(13, "union", 1, 4, firstPartner, "1970-01-01"),
      link(14, "parent_of", 1, 8, undatedChild),
      link(15, "parent_of", 1, 7, youngerChild),
      link(16, "parent_of", 1, 6, olderChild),
    ],
    [],
  );

  it("sorts parents and children from the oldest", () => {
    expect(family.parents.map(({ person }) => person.id)).toEqual([3, 2]);
    // Unknown birth dates come last.
    expect(family.children.map(({ person }) => person.id)).toEqual([6, 7, 8]);
  });

  it("sorts unions by date and keeps their date", () => {
    expect(family.unions.map(({ person }) => person.id)).toEqual([4, 5]);
    expect(family.unions[0].date).toEqual({
      start: "1970-01-01",
      precision: "year",
    });
  });

  it("keeps the link's id, to edit or remove it", () => {
    expect(family.parents[0].relationshipId).toBe(11);
  });
});

describe("buildFamily: siblings", () => {
  const brother = relative(20, "Jean", "1955-01-01");
  const halfSister = relative(21, "Claire", "1965-01-01");

  it("lists each sibling once, with the parents they share", () => {
    const family = buildFamily(
      1,
      [],
      [
        { parentId: 2, sibling: brother },
        { parentId: 3, sibling: brother },
        { parentId: 2, sibling: halfSister },
      ],
    );
    expect(family.siblings).toEqual([
      { person: brother, sharedParentIds: [2, 3] },
      { person: halfSister, sharedParentIds: [2] },
    ]);
  });

  it("never lists the person as their own sibling", () => {
    const family = buildFamily(
      1,
      [],
      [{ parentId: 2, sibling: relative(1, "Moi") }],
    );
    expect(family.siblings).toEqual([]);
  });
});
