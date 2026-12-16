import { describe, expect, it } from "vitest";

import type { Person } from "@/db/schema/people";
import { EMPTY_FUZZY_DATE_FORM, type FuzzyDateFormValues } from "@/lib/dates";

import {
  personSchema,
  readPersonForm,
  toPersonFormValues,
  type PersonFormValues,
} from "./validation";

const empty: PersonFormValues = {
  firstName: "",
  lastName: "",
  birthName: "",
  nickname: "",
  job: "",
  sex: "unknown",
  birthDate: EMPTY_FUZZY_DATE_FORM,
  birthPlace: "",
  deathDate: EMPTY_FUZZY_DATE_FORM,
  deathPlace: "",
  notes: "",
};

const year = (value: string): FuzzyDateFormValues => ({
  ...EMPTY_FUZZY_DATE_FORM,
  precision: "year",
  year: value,
});

const decade = (value: string): FuzzyDateFormValues => ({
  ...EMPTY_FUZZY_DATE_FORM,
  precision: "decade",
  decade: value,
});

function parse(values: Partial<PersonFormValues>) {
  return personSchema.safeParse({ ...empty, ...values });
}

function errorsOf(values: Partial<PersonFormValues>) {
  const result = parse(values);
  if (result.success) return {};
  return Object.fromEntries(
    result.error.issues.map((issue) => [issue.path[0], issue.message]),
  );
}

describe("personSchema", () => {
  it("only needs a first name", () => {
    const result = parse({ firstName: " Jeanne " });
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({
      firstName: "Jeanne",
      lastName: null,
      birthName: null,
      nickname: null,
      job: null,
      sex: "unknown",
      birthDate: null,
      birthPlace: null,
      deathDate: null,
      deathPlace: null,
      notes: null,
    });
  });

  it("requires the first name", () => {
    expect(errorsOf({ firstName: "  " })).toEqual({
      firstName: "Saisissez le prénom.",
    });
  });

  it("refuses an unknown sex", () => {
    expect(errorsOf({ firstName: "Jeanne", sex: "other" })).toEqual({
      sex: "Choisissez une option.",
    });
  });

  it("turns the dates into ranges", () => {
    const result = parse({
      firstName: "Jeanne",
      birthDate: decade("1930"),
      deathDate: year("2001"),
    });
    expect(result.data?.birthDate).toEqual({
      start: "1930-01-01",
      end: "1939-12-31",
      precision: "decade",
    });
    expect(result.data?.deathDate).toEqual({
      start: "2001-01-01",
      end: "2001-12-31",
      precision: "year",
    });
  });

  it("reports an incomplete date on the date's field", () => {
    expect(errorsOf({ firstName: "Jeanne", birthDate: year("") })).toEqual({
      birthDate: expect.any(String),
    });
  });

  it("refuses a death before the birth", () => {
    expect(
      errorsOf({
        firstName: "Jeanne",
        birthDate: year("1932"),
        deathDate: year("1920"),
      }),
    ).toEqual({ deathDate: "Le décès ne peut pas précéder la naissance." });
  });

  it("accepts overlapping fuzzy dates", () => {
    // Born in the 1920s, died in 1925: possible.
    expect(
      parse({
        firstName: "Jeanne",
        birthDate: decade("1920"),
        deathDate: year("1925"),
      }).success,
    ).toBe(true);
  });

  it("keeps the typed place names, trimmed", () => {
    const result = parse({
      firstName: "Jeanne",
      birthPlace: "  Mairie, Lyon ",
      deathPlace: "",
    });
    expect(result.data?.birthPlace).toBe("Mairie, Lyon");
    expect(result.data?.deathPlace).toBeNull();
  });
});

describe("readPersonForm", () => {
  it("reads every field, dates included", () => {
    const formData = new FormData();
    formData.set("firstName", "Jeanne");
    formData.set("sex", "female");
    formData.set("birthDate.precision", "year");
    formData.set("birthDate.year", "1932");
    formData.set("birthPlace", "Lyon");
    expect(readPersonForm(formData)).toEqual({
      ...empty,
      firstName: "Jeanne",
      sex: "female",
      birthDate: year("1932"),
      birthPlace: "Lyon",
    });
  });
});

describe("toPersonFormValues", () => {
  it("fills in the form from a stored person", () => {
    const person = {
      id: 1,
      firstName: "Jeanne",
      lastName: "Martin",
      birthName: "Dupont",
      nickname: null,
      job: "institutrice",
      sex: "female",
      birthDateStart: "1932-01-01",
      birthDateEnd: "1932-12-31",
      birthDatePrecision: "year",
      birthPlaceId: 3,
      deathDateStart: null,
      deathDateEnd: null,
      deathDatePrecision: null,
      deathPlaceId: null,
      portraitPhotoId: null,
      biography: null,
      notes: null,
      status: "incomplete",
      completionScore: 60,
      createdAt: new Date(),
      updatedAt: new Date(),
    } satisfies Person;

    expect(toPersonFormValues(person, { birth: "Lyon", death: null })).toEqual({
      ...empty,
      firstName: "Jeanne",
      lastName: "Martin",
      birthName: "Dupont",
      job: "institutrice",
      sex: "female",
      birthDate: year("1932"),
      birthPlace: "Lyon",
    });
  });
});
