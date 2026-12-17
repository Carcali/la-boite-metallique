import { z } from "zod";

import { sex } from "@/db/schema/enums";
import type { Person } from "@/db/schema/people";
import {
  optionalFuzzyDateSchema,
  readFuzzyDateForm,
  toFuzzyDateFormValues,
  type FuzzyDateFormValues,
} from "@/lib/dates";
import { optionalText, readText } from "@/lib/validation";

export const SEXES = sex.enumValues;
export type Sex = (typeof SEXES)[number];

export const SEX_LABELS: Record<Sex, string> = {
  female: "Femme",
  male: "Homme",
  unknown: "Inconnu",
};

/** The form's fields, as typed (always strings). */
export type PersonFormValues = {
  firstName: string;
  lastName: string;
  birthName: string;
  nickname: string;
  job: string;
  sex: string;
  birthDate: FuzzyDateFormValues;
  /** Typed text: a known place's label, or the name of a new place. */
  birthPlace: string;
  deathDate: FuzzyDateFormValues;
  deathPlace: string;
  notes: string;
};

export type PersonFormState = {
  errors?: Partial<Record<keyof PersonFormValues, string[]>>;
  /** Error about the whole form (person deleted meanwhile…). */
  formError?: string;
  /** Values to show again after a validation error. */
  values?: PersonFormValues;
};

const NAME_MAX_LENGTH = 100;
const JOB_MAX_LENGTH = 200;
// A place label is "<name>, <city>": longer than a place name alone.
const PLACE_FIELD_MAX_LENGTH = 300;
const NOTES_MAX_LENGTH = 5000;

// Shared with the quick creation of a person in the family links form.
export const firstNameSchema = z
  .string()
  .trim()
  .min(1, "Saisissez le prénom.")
  .max(NAME_MAX_LENGTH, `Le prénom : ${NAME_MAX_LENGTH} caractères maximum.`);
export const lastNameSchema = optionalText("Le nom", NAME_MAX_LENGTH);
export const sexSchema = z.enum(SEXES, { error: "Choisissez une option." });

export const personSchema = z
  .object({
    firstName: firstNameSchema,
    lastName: lastNameSchema,
    birthName: optionalText("Le nom de naissance", NAME_MAX_LENGTH),
    nickname: optionalText("Le surnom", NAME_MAX_LENGTH),
    job: optionalText("Le métier", JOB_MAX_LENGTH),
    sex: sexSchema,
    birthDate: optionalFuzzyDateSchema,
    birthPlace: optionalText("Le lieu de naissance", PLACE_FIELD_MAX_LENGTH),
    deathDate: optionalFuzzyDateSchema,
    deathPlace: optionalText("Le lieu de décès", PLACE_FIELD_MAX_LENGTH),
    notes: optionalText("Les notes", NOTES_MAX_LENGTH),
  })
  // Fuzzy dates are ranges: refused only when the whole death range comes
  // before the whole birth range ("années 1920" then "1925" is accepted).
  .superRefine((person, context) => {
    if (
      person.birthDate &&
      person.deathDate &&
      person.deathDate.end < person.birthDate.start
    ) {
      context.addIssue({
        code: "custom",
        message: "Le décès ne peut pas précéder la naissance.",
        path: ["deathDate"],
      });
    }
  });

export type PersonInput = z.infer<typeof personSchema>;

export function readPersonForm(formData: FormData): PersonFormValues {
  return {
    firstName: readText(formData, "firstName"),
    lastName: readText(formData, "lastName"),
    birthName: readText(formData, "birthName"),
    nickname: readText(formData, "nickname"),
    job: readText(formData, "job"),
    sex: readText(formData, "sex"),
    birthDate: readFuzzyDateForm(formData, "birthDate"),
    birthPlace: readText(formData, "birthPlace"),
    deathDate: readFuzzyDateForm(formData, "deathDate"),
    deathPlace: readText(formData, "deathPlace"),
    notes: readText(formData, "notes"),
  };
}

/** Fills in the edit form from a stored person and its places' labels. */
export function toPersonFormValues(
  person: Person,
  placeLabels: { birth: string | null; death: string | null },
): PersonFormValues {
  return {
    firstName: person.firstName,
    lastName: person.lastName ?? "",
    birthName: person.birthName ?? "",
    nickname: person.nickname ?? "",
    job: person.job ?? "",
    sex: person.sex,
    birthDate: toFuzzyDateFormValues({
      start: person.birthDateStart,
      precision: person.birthDatePrecision,
    }),
    birthPlace: placeLabels.birth ?? "",
    deathDate: toFuzzyDateFormValues({
      start: person.deathDateStart,
      precision: person.deathDatePrecision,
    }),
    deathPlace: placeLabels.death ?? "",
    notes: person.notes ?? "",
  };
}
