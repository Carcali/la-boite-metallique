import { describe, expect, it } from "vitest";

import { EMPTY_FUZZY_DATE_FORM } from "@/lib/dates";

import {
  readRelationshipForm,
  relationshipSchema,
  type RelationshipFormValues,
} from "./validation";

const empty: RelationshipFormValues = {
  mode: "",
  relative: "",
  firstName: "",
  lastName: "",
  sex: "",
  date: EMPTY_FUZZY_DATE_FORM,
};

function errorsOf(values: Partial<RelationshipFormValues>) {
  const result = relationshipSchema.safeParse({ ...empty, ...values });
  if (result.success) return {};
  return Object.fromEntries(
    result.error.issues.map((issue) => [issue.path[0], issue.message]),
  );
}

describe("relationshipSchema", () => {
  it("needs a mode", () => {
    expect(errorsOf({})).toEqual({
      mode: "Choisissez une fiche existante ou une nouvelle fiche.",
    });
  });

  it("needs a chosen person in existing mode", () => {
    expect(errorsOf({ mode: "existing", relative: "  " })).toEqual({
      relative: "Choisissez une personne parmi les fiches proposées.",
    });
    expect(
      relationshipSchema.parse({
        ...empty,
        mode: "existing",
        relative: " Jeanne Martin (1932) ",
      }),
    ).toEqual({
      mode: "existing",
      relative: "Jeanne Martin (1932)",
      date: null,
    });
  });

  it("needs a first name and a sex for a new person", () => {
    expect(errorsOf({ mode: "new" })).toEqual({
      firstName: "Saisissez le prénom.",
      sex: "Choisissez une option.",
    });
    expect(
      relationshipSchema.parse({
        ...empty,
        mode: "new",
        firstName: "Pierre",
        sex: "male",
      }),
    ).toEqual({
      mode: "new",
      firstName: "Pierre",
      lastName: null,
      sex: "male",
      date: null,
    });
  });

  it("turns the union date into a range", () => {
    const result = relationshipSchema.parse({
      ...empty,
      mode: "existing",
      relative: "Pierre Martin",
      date: { ...EMPTY_FUZZY_DATE_FORM, precision: "year", year: "1955" },
    });
    expect(result.date).toEqual({
      start: "1955-01-01",
      end: "1955-12-31",
      precision: "year",
    });
  });
});

describe("readRelationshipForm", () => {
  it("reads every field, the date included", () => {
    const formData = new FormData();
    formData.set("mode", "new");
    formData.set("firstName", "Pierre");
    formData.set("date.precision", "decade");
    formData.set("date.decade", "1950");
    expect(readRelationshipForm(formData)).toEqual({
      ...empty,
      mode: "new",
      firstName: "Pierre",
      date: { ...EMPTY_FUZZY_DATE_FORM, precision: "decade", decade: "1950" },
    });
  });
});
