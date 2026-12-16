import { describe, expect, it } from "vitest";

import {
  daysInMonth,
  EMPTY_FUZZY_DATE_FORM,
  FORM_DECADES,
  formatFuzzyDate,
  fromFuzzyDateRange,
  fuzzyDateSchema,
  optionalFuzzyDateSchema,
  readFuzzyDateForm,
  toFuzzyDateFormValues,
  toFuzzyDateRange,
  type DatePrecision,
  type FuzzyDateFormValues,
  type FuzzyDateInput,
} from "./dates";

describe("daysInMonth", () => {
  it("handles months of 30 and 31 days", () => {
    expect(daysInMonth(1958, 6)).toBe(30);
    expect(daysInMonth(1958, 12)).toBe(31);
  });

  it("handles leap years", () => {
    expect(daysInMonth(1960, 2)).toBe(29);
    expect(daysInMonth(1958, 2)).toBe(28);
    expect(daysInMonth(1900, 2)).toBe(28);
    expect(daysInMonth(2000, 2)).toBe(29);
  });
});

describe("toFuzzyDateRange", () => {
  it.each<[FuzzyDateInput, string, string]>([
    [
      { precision: "day", year: 1958, month: 6, day: 12 },
      "1958-06-12",
      "1958-06-12",
    ],
    [{ precision: "month", year: 1958, month: 6 }, "1958-06-01", "1958-06-30"],
    [{ precision: "month", year: 1960, month: 2 }, "1960-02-01", "1960-02-29"],
    [{ precision: "year", year: 1958 }, "1958-01-01", "1958-12-31"],
    [{ precision: "decade", decade: 1960 }, "1960-01-01", "1969-12-31"],
    [{ precision: "circa", year: 1950 }, "1948-01-01", "1952-12-31"],
  ])("%o → %s / %s", (input, start, end) => {
    expect(toFuzzyDateRange(input)).toEqual({
      start,
      end,
      precision: input.precision,
    });
  });
});

describe("fromFuzzyDateRange", () => {
  it.each<FuzzyDateInput>([
    { precision: "day", year: 1958, month: 6, day: 12 },
    { precision: "month", year: 1958, month: 6 },
    { precision: "year", year: 1958 },
    { precision: "decade", decade: 1960 },
    { precision: "circa", year: 1950 },
  ])("gives back the entry %o", (input) => {
    expect(fromFuzzyDateRange(toFuzzyDateRange(input))).toEqual(input);
  });

  it("returns null without a date", () => {
    expect(fromFuzzyDateRange({ start: null, precision: null })).toBeNull();
  });
});

describe("formatFuzzyDate", () => {
  it.each<[FuzzyDateInput, string]>([
    [{ precision: "day", year: 1958, month: 6, day: 12 }, "12 juin 1958"],
    [{ precision: "day", year: 1958, month: 6, day: 1 }, "1er juin 1958"],
    [{ precision: "month", year: 1958, month: 8 }, "août 1958"],
    [{ precision: "year", year: 1958 }, "1958"],
    [{ precision: "year", year: 1967 }, "1967"],
    [{ precision: "decade", decade: 1960 }, "années 1960"],
    [{ precision: "decade", decade: 1910 }, "années 1910"],
    [{ precision: "decade", decade: 2010 }, "années 2010"],
    [{ precision: "circa", year: 1950 }, "vers 1950"],
  ])("%o → %s", (input, expected) => {
    expect(formatFuzzyDate(toFuzzyDateRange(input))).toBe(expected);
  });

  it("returns null without a date", () => {
    expect(formatFuzzyDate({ start: null, precision: null })).toBeNull();
  });
});

describe("fuzzyDateSchema", () => {
  it("accepts form strings and returns the range", () => {
    const result = fuzzyDateSchema.safeParse({
      precision: "day",
      year: "1958",
      month: "6",
      day: "12",
    });
    expect(result.data).toEqual({
      start: "1958-06-12",
      end: "1958-06-12",
      precision: "day",
    });
  });

  it("ignores fields that do not belong to the precision", () => {
    const result = fuzzyDateSchema.safeParse({
      precision: "year",
      year: "1958",
      month: "6",
    });
    expect(result.data?.start).toBe("1958-01-01");
  });

  it("rejects a day that does not exist", () => {
    const result = fuzzyDateSchema.safeParse({
      precision: "day",
      year: "1958",
      month: "2",
      day: "29",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["day"]);
  });

  it("accepts 29 February in a leap year", () => {
    const result = fuzzyDateSchema.safeParse({
      precision: "day",
      year: "1960",
      month: "2",
      day: "29",
    });
    expect(result.success).toBe(true);
  });

  it.each(["195", "abc", "", "3000"])("rejects the year %j", (year) => {
    const result = fuzzyDateSchema.safeParse({ precision: "year", year });
    expect(result.success).toBe(false);
  });

  it("rejects a decade that is not a multiple of 10", () => {
    const result = fuzzyDateSchema.safeParse({
      precision: "decade",
      decade: "1965",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an unknown precision", () => {
    const result = fuzzyDateSchema.safeParse({
      precision: "century",
      year: "1958",
    });
    expect(result.success).toBe(false);
  });
});

describe("optionalFuzzyDateSchema", () => {
  it.each([undefined, null, {}, { precision: "" }])(
    "turns %j into null",
    (value) => {
      expect(optionalFuzzyDateSchema.parse(value)).toBeNull();
    },
  );

  it("still validates a filled date", () => {
    expect(
      optionalFuzzyDateSchema.safeParse({ precision: "year", year: "195" })
        .success,
    ).toBe(false);
    expect(
      optionalFuzzyDateSchema.parse({ precision: "circa", year: "1950" }),
    ).toEqual({ start: "1948-01-01", end: "1952-12-31", precision: "circa" });
  });
});

describe("FORM_DECADES", () => {
  it("goes from the 1800s to the 2020s", () => {
    expect(FORM_DECADES[0]).toBe(1800);
    expect(FORM_DECADES.at(-1)).toBe(2020);
    expect(FORM_DECADES).toHaveLength(23);
  });
});

describe("readFuzzyDateForm", () => {
  it("reads the fields named after the prefix", () => {
    const formData = new FormData();
    formData.set("birthDate.precision", "month");
    formData.set("birthDate.month", "6");
    formData.set("birthDate.year", "1958");
    formData.set("deathDate.year", "2001");
    expect(readFuzzyDateForm(formData, "birthDate")).toEqual({
      precision: "month",
      day: "",
      month: "6",
      year: "1958",
      decade: "",
    });
  });

  it("gives an empty form when nothing was sent", () => {
    expect(readFuzzyDateForm(new FormData(), "deathDate")).toEqual(
      EMPTY_FUZZY_DATE_FORM,
    );
  });

  it("is accepted by optionalFuzzyDateSchema", () => {
    const formData = new FormData();
    formData.set("d.precision", "decade");
    formData.set("d.decade", "1930");
    expect(
      optionalFuzzyDateSchema.parse(readFuzzyDateForm(formData, "d")),
    ).toEqual({ start: "1930-01-01", end: "1939-12-31", precision: "decade" });
  });
});

describe("toFuzzyDateFormValues", () => {
  it.each<[string, DatePrecision, Partial<FuzzyDateFormValues>]>([
    ["1958-06-12", "day", { day: "12", month: "6", year: "1958" }],
    ["1958-06-01", "month", { month: "6", year: "1958" }],
    ["1958-01-01", "year", { year: "1958" }],
    ["1960-01-01", "decade", { decade: "1960" }],
    ["1948-01-01", "circa", { year: "1950" }],
  ])("fills in the form for %s (%s)", (start, precision, fields) => {
    expect(
      toFuzzyDateFormValues({
        start,
        precision,
      }),
    ).toEqual({ ...EMPTY_FUZZY_DATE_FORM, precision, ...fields });
  });

  it("gives an empty form without a date", () => {
    expect(toFuzzyDateFormValues({ start: null, precision: null })).toEqual(
      EMPTY_FUZZY_DATE_FORM,
    );
  });
});
