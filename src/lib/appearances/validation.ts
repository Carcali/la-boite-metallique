import { z } from "zod";

import { certainty } from "@/db/schema/enums";
import {
  firstNameSchema,
  lastNameSchema,
  sexSchema,
} from "@/lib/people/validation";
import { optionalText, readText } from "@/lib/validation";

// Who is on a photo (table appearances): a person, where they stand and how
// sure we are. Added, edited and removed from the photo's page.

export const CERTAINTIES = certainty.enumValues;
export type Certainty = (typeof CERTAINTIES)[number];

export const CERTAINTY_LABELS: Record<Certainty, string> = {
  certain: "Certaine",
  probable: "Probable",
  unconfirmed: "À confirmer",
};

/** The add form's fields, as typed (always strings). */
export type AppearanceFormValues = {
  /** "existing": a record chosen among the suggestions; "new": created here. */
  mode: string;
  /** Label of an existing person, chosen among the suggestions. */
  person: string;
  /** New person. */
  firstName: string;
  lastName: string;
  sex: string;
  position: string;
  certainty: string;
};

export type AppearanceFormState = {
  errors?: Partial<Record<keyof AppearanceFormValues, string[]>>;
  /** Error about the whole form (photo deleted meanwhile…). */
  formError?: string;
  /** Values to show again after a validation error. */
  values?: AppearanceFormValues;
};

/** The edit form: the person is fixed, only these two fields change. */
export type AppearanceDetailsFormValues = Pick<
  AppearanceFormValues,
  "position" | "certainty"
>;

export type AppearanceDetailsFormState = {
  errors?: Partial<Record<keyof AppearanceDetailsFormValues, string[]>>;
  formError?: string;
  values?: AppearanceDetailsFormValues;
};

// A person label is "Jeanne Martin (née Dupont, 12 juin 1932) (n° 12)".
const LABEL_MAX_LENGTH = 400;
const POSITION_MAX_LENGTH = 200;

const CHOOSE_PERSON = "Choisissez une personne parmi les fiches proposées.";

const detailsShape = {
  position: optionalText("La position", POSITION_MAX_LENGTH),
  certainty: z.enum(CERTAINTIES, { error: "Choisissez une option." }),
};

export const appearanceSchema = z.discriminatedUnion(
  "mode",
  [
    z.object({
      mode: z.literal("existing"),
      person: z
        .string()
        .trim()
        .min(1, CHOOSE_PERSON)
        .max(LABEL_MAX_LENGTH, CHOOSE_PERSON),
      ...detailsShape,
    }),
    z.object({
      mode: z.literal("new"),
      firstName: firstNameSchema,
      lastName: lastNameSchema,
      sex: sexSchema,
      ...detailsShape,
    }),
  ],
  { error: "Choisissez une fiche existante ou une nouvelle fiche." },
);

export type AppearanceInput = z.infer<typeof appearanceSchema>;

export const appearanceDetailsSchema = z.object(detailsShape);

export function readAppearanceForm(formData: FormData): AppearanceFormValues {
  return {
    mode: readText(formData, "mode"),
    person: readText(formData, "person"),
    firstName: readText(formData, "firstName"),
    lastName: readText(formData, "lastName"),
    sex: readText(formData, "sex"),
    ...readAppearanceDetailsForm(formData),
  };
}

export function readAppearanceDetailsForm(
  formData: FormData,
): AppearanceDetailsFormValues {
  return {
    position: readText(formData, "position"),
    certainty: readText(formData, "certainty"),
  };
}
