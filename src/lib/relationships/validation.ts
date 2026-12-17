import { z } from "zod";

import {
  optionalFuzzyDateSchema,
  readFuzzyDateForm,
  type FuzzyDateFormValues,
} from "@/lib/dates";
import {
  firstNameSchema,
  lastNameSchema,
  sexSchema,
} from "@/lib/people/validation";
import { readText } from "@/lib/validation";

/**
 * The kind of relative added from a person's page. "parent" and "child" are
 * both stored as parent_of, in one direction or the other.
 */
export const RELATIVE_KINDS = ["parent", "child", "union"] as const;
export type RelativeKind = (typeof RELATIVE_KINDS)[number];
export const relativeKindSchema = z.enum(RELATIVE_KINDS);

export const RELATIVE_KIND_LABELS: Record<
  RelativeKind,
  { add: string; relative: string }
> = {
  parent: { add: "Ajouter un parent", relative: "Parent" },
  child: { add: "Ajouter un enfant", relative: "Enfant" },
  union: { add: "Ajouter une union", relative: "Conjoint ou conjointe" },
};

/** The relative is an existing record, or a new one created with the link. */
export const PERSON_MODES = ["existing", "new"] as const;

/** The form's fields, as typed (always strings). */
export type RelationshipFormValues = {
  mode: string;
  /** Label of an existing person, chosen among the suggestions. */
  relative: string;
  /** New person. */
  firstName: string;
  lastName: string;
  sex: string;
  /** Date of the union (unions only). */
  date: FuzzyDateFormValues;
};

export type RelationshipFormState = {
  errors?: Partial<Record<keyof RelationshipFormValues, string[]>>;
  /** Error about the whole form (person deleted meanwhile…). */
  formError?: string;
  /** Values to show again after a validation error. */
  values?: RelationshipFormValues;
};

// A person label is "Jeanne Martin (née Dupont, 12 juin 1932) (n° 12)".
const LABEL_MAX_LENGTH = 400;

export const relationshipSchema = z.discriminatedUnion(
  "mode",
  [
    z.object({
      mode: z.literal("existing"),
      relative: z
        .string()
        .trim()
        .min(1, "Choisissez une personne parmi les fiches proposées.")
        .max(
          LABEL_MAX_LENGTH,
          "Choisissez une personne parmi les fiches proposées.",
        ),
      date: optionalFuzzyDateSchema,
    }),
    z.object({
      mode: z.literal("new"),
      firstName: firstNameSchema,
      lastName: lastNameSchema,
      sex: sexSchema,
      date: optionalFuzzyDateSchema,
    }),
  ],
  { error: "Choisissez une fiche existante ou une nouvelle fiche." },
);

export type RelationshipInput = z.infer<typeof relationshipSchema>;

export function readRelationshipForm(
  formData: FormData,
): RelationshipFormValues {
  return {
    mode: readText(formData, "mode"),
    relative: readText(formData, "relative"),
    firstName: readText(formData, "firstName"),
    lastName: readText(formData, "lastName"),
    sex: readText(formData, "sex"),
    date: readFuzzyDateForm(formData, "date"),
  };
}

/** Editing a union: only its date can change. */
export const unionDateSchema = z.object({ date: optionalFuzzyDateSchema });

export type UnionDateFormState = {
  errors?: { date?: string[] };
  formError?: string;
  values?: { date: FuzzyDateFormValues };
};
