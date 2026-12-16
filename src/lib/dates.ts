import { z } from "zod";

import { datePrecision } from "@/db/schema/enums";

// Fuzzy dates (see docs/PROJET.md, §4): a date is stored as a range
// (start, end) plus the precision it was entered with.

export const DATE_PRECISIONS = datePrecision.enumValues;
export type DatePrecision = (typeof DATE_PRECISIONS)[number];

/** "vers 1950" covers 1950 ± CIRCA_YEARS. */
export const CIRCA_YEARS = 2;

/** Sanity bounds: they catch typos such as "195" instead of "1958". */
export const MIN_YEAR = 1500;
export const MAX_YEAR = 2100;

export const MONTH_NAMES = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
] as const;

export const DATE_PRECISION_LABELS: Record<DatePrecision, string> = {
  day: "Jour précis",
  month: "Mois",
  year: "Année",
  decade: "Décennie",
  circa: "Environ (± 2 ans)",
};

/** What the guided form collects, depending on the chosen precision. */
export type FuzzyDateInput =
  | { precision: "day"; year: number; month: number; day: number }
  | { precision: "month"; year: number; month: number }
  | { precision: "year"; year: number }
  | { precision: "decade"; decade: number }
  | { precision: "circa"; year: number };

/** What is stored in the database (ISO dates: "1958-06-12"). */
export type FuzzyDateRange = {
  start: string;
  end: string;
  precision: DatePrecision;
};

/** The three nullable columns as read from the database. */
export type StoredFuzzyDate = {
  start: string | null;
  precision: DatePrecision | null;
};

/** Number of days in a month (1–12), leap years included. */
export function daysInMonth(year: number, month: number): number {
  // Day 0 of the next month is the last day of this one.
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function toIsoDate(year: number, month: number, day: number): string {
  return [
    String(year).padStart(4, "0"),
    String(month).padStart(2, "0"),
    String(day).padStart(2, "0"),
  ].join("-");
}

function parseIsoDate(value: string): {
  year: number;
  month: number;
  day: number;
} {
  const [year, month, day] = value.split("-").map(Number);
  return { year, month, day };
}

/** Turns a guided entry into the range stored in the database. */
export function toFuzzyDateRange(input: FuzzyDateInput): FuzzyDateRange {
  switch (input.precision) {
    case "day": {
      const date = toIsoDate(input.year, input.month, input.day);
      return { start: date, end: date, precision: "day" };
    }
    case "month":
      return {
        start: toIsoDate(input.year, input.month, 1),
        end: toIsoDate(
          input.year,
          input.month,
          daysInMonth(input.year, input.month),
        ),
        precision: "month",
      };
    case "year":
      return {
        start: toIsoDate(input.year, 1, 1),
        end: toIsoDate(input.year, 12, 31),
        precision: "year",
      };
    case "decade":
      return {
        start: toIsoDate(input.decade, 1, 1),
        end: toIsoDate(input.decade + 9, 12, 31),
        precision: "decade",
      };
    case "circa":
      return {
        start: toIsoDate(input.year - CIRCA_YEARS, 1, 1),
        end: toIsoDate(input.year + CIRCA_YEARS, 12, 31),
        precision: "circa",
      };
  }
}

/** The reverse of toFuzzyDateRange(), to fill in the form when editing. */
export function fromFuzzyDateRange(
  date: StoredFuzzyDate,
): FuzzyDateInput | null {
  if (!date.start || !date.precision) return null;
  const { year, month, day } = parseIsoDate(date.start);
  switch (date.precision) {
    case "day":
      return { precision: "day", year, month, day };
    case "month":
      return { precision: "month", year, month };
    case "year":
      return { precision: "year", year };
    case "decade":
      return { precision: "decade", decade: year };
    case "circa":
      return { precision: "circa", year: year + CIRCA_YEARS };
  }
}

/**
 * Displays a fuzzy date in French: "12 juin 1958", "1er juin 1958",
 * "juin 1958", "1958", "années 1960", "vers 1950". Null when there is no date.
 */
export function formatFuzzyDate(date: StoredFuzzyDate): string | null {
  const input = fromFuzzyDateRange(date);
  if (!input) return null;
  switch (input.precision) {
    case "day":
      return `${input.day === 1 ? "1er" : input.day} ${MONTH_NAMES[input.month - 1]} ${input.year}`;
    case "month":
      return `${MONTH_NAMES[input.month - 1]} ${input.year}`;
    case "year":
      return String(input.year);
    case "decade":
      // Always in full: "années 10" could mean 1910 or 2010.
      return `années ${input.decade}`;
    case "circa":
      return `vers ${input.year}`;
  }
}

// --- Form -------------------------------------------------------------------

/** Decades offered in the guided form; earlier dates use "year" or "circa". */
export const FORM_DECADES = Array.from(
  { length: (2020 - 1800) / 10 + 1 },
  (_, index) => 1800 + index * 10,
);

/** The guided form's fields, as typed (always strings; "" when unused). */
export type FuzzyDateFormValues = {
  precision: string;
  day: string;
  month: string;
  year: string;
  decade: string;
};

export const EMPTY_FUZZY_DATE_FORM: FuzzyDateFormValues = {
  precision: "",
  day: "",
  month: "",
  year: "",
  decade: "",
};

/** Reads the fields of a fuzzy date named "<prefix>.precision", "<prefix>.year"… */
export function readFuzzyDateForm(
  formData: FormData,
  prefix: string,
): FuzzyDateFormValues {
  const read = (field: keyof FuzzyDateFormValues) => {
    const value = formData.get(`${prefix}.${field}`);
    return typeof value === "string" ? value : "";
  };
  return {
    precision: read("precision"),
    day: read("day"),
    month: read("month"),
    year: read("year"),
    decade: read("decade"),
  };
}

/** Fills in the guided form from a stored date (empty form without a date). */
export function toFuzzyDateFormValues(
  date: StoredFuzzyDate,
): FuzzyDateFormValues {
  const input = fromFuzzyDateRange(date);
  if (!input) return EMPTY_FUZZY_DATE_FORM;
  const values = { ...EMPTY_FUZZY_DATE_FORM, precision: input.precision };
  switch (input.precision) {
    case "day":
      return {
        ...values,
        day: String(input.day),
        month: String(input.month),
        year: String(input.year),
      };
    case "month":
      return {
        ...values,
        month: String(input.month),
        year: String(input.year),
      };
    case "year":
    case "circa":
      return { ...values, year: String(input.year) };
    case "decade":
      return { ...values, decade: String(input.decade) };
  }
}

// --- Validation (zod) -------------------------------------------------------
// Form fields arrive as strings: z.coerce turns them into numbers.

const yearField = z.coerce
  .number({ error: "Saisissez une année." })
  .int("Saisissez une année.")
  .min(MIN_YEAR, `Saisissez une année entre ${MIN_YEAR} et ${MAX_YEAR}.`)
  .max(MAX_YEAR, `Saisissez une année entre ${MIN_YEAR} et ${MAX_YEAR}.`);

const monthField = z.coerce
  .number({ error: "Choisissez un mois." })
  .int("Choisissez un mois.")
  .min(1, "Choisissez un mois.")
  .max(12, "Choisissez un mois.");

const dayField = z.coerce
  .number({ error: "Saisissez un jour." })
  .int("Saisissez un jour.")
  .min(1, "Saisissez un jour entre 1 et 31.")
  .max(31, "Saisissez un jour entre 1 et 31.");

const decadeField = z.coerce
  .number({ error: "Choisissez une décennie." })
  .int("Choisissez une décennie.")
  .min(MIN_YEAR, "Choisissez une décennie.")
  .max(MAX_YEAR, "Choisissez une décennie.")
  .refine((value) => value % 10 === 0, "Choisissez une décennie.");

/** Validates a guided entry and turns it into the range to store. */
export const fuzzyDateSchema = z
  .discriminatedUnion(
    "precision",
    [
      z
        .object({
          precision: z.literal("day"),
          year: yearField,
          month: monthField,
          day: dayField,
        })
        .refine((value) => value.day <= daysInMonth(value.year, value.month), {
          message: "Ce jour n'existe pas dans ce mois.",
          path: ["day"],
        }),
      z.object({
        precision: z.literal("month"),
        year: yearField,
        month: monthField,
      }),
      z.object({ precision: z.literal("year"), year: yearField }),
      z.object({ precision: z.literal("decade"), decade: decadeField }),
      z.object({ precision: z.literal("circa"), year: yearField }),
    ],
    { error: "Choisissez une précision." },
  )
  .transform(toFuzzyDateRange);

function isEmptyEntry(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value !== "object") return false;
  const precision = (value as { precision?: unknown }).precision;
  return precision === undefined || precision === null || precision === "";
}

/** Same as fuzzyDateSchema, but no precision chosen means "no date" (null). */
export const optionalFuzzyDateSchema = z.preprocess(
  (value) => (isEmptyEntry(value) ? null : value),
  fuzzyDateSchema.nullable(),
);
