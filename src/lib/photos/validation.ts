import { z } from "zod";

import type { Photo } from "@/db/schema/photos";
import {
  optionalFuzzyDateSchema,
  readFuzzyDateForm,
  toFuzzyDateFormValues,
  type FuzzyDateFormValues,
} from "@/lib/dates";
import { idSchema, optionalText, readText } from "@/lib/validation";

/** The edit form's fields, as typed (always strings). */
export type PhotoFormValues = {
  title: string;
  date: FuzzyDateFormValues;
  /** Typed text: a known place's label, or the name of a new place. */
  place: string;
  /** The chosen chapter's id, or "" for none. */
  chapter: string;
  caption: string;
};

export type PhotoFormState = {
  errors?: Partial<Record<keyof PhotoFormValues, string[]>>;
  /** Error about the whole form (photo deleted meanwhile…). */
  formError?: string;
  /** Values to show again after a validation error. */
  values?: PhotoFormValues;
};

const TITLE_MAX_LENGTH = 200;
// A place label is "<name>, <city>": longer than a place name alone.
const PLACE_FIELD_MAX_LENGTH = 300;
const CAPTION_MAX_LENGTH = 1000;

const CHAPTER_ERROR = "Choisissez un chapitre de la liste.";

/** "" means no chapter; otherwise a chapter's id, sent as text by the form. */
const chapterSchema = z
  .string()
  .trim()
  .transform((value, context) => {
    if (value === "") return null;
    const id = /^\d+$/.test(value) ? idSchema.safeParse(Number(value)) : null;
    if (!id?.success) {
      context.addIssue({ code: "custom", message: CHAPTER_ERROR });
      return z.NEVER;
    }
    return id.data;
  });

export const photoSchema = z.object({
  title: optionalText("Le titre", TITLE_MAX_LENGTH),
  date: optionalFuzzyDateSchema,
  place: optionalText("Le lieu", PLACE_FIELD_MAX_LENGTH),
  chapter: chapterSchema,
  caption: optionalText("La légende", CAPTION_MAX_LENGTH),
});

export type PhotoInput = z.infer<typeof photoSchema>;

export function readPhotoForm(formData: FormData): PhotoFormValues {
  return {
    title: readText(formData, "title"),
    date: readFuzzyDateForm(formData, "date"),
    place: readText(formData, "place"),
    chapter: readText(formData, "chapter"),
    caption: readText(formData, "caption"),
  };
}

/** Fills in the edit form from a stored photo and its place's label. */
export function toPhotoFormValues(
  photo: Pick<
    Photo,
    "title" | "dateStart" | "datePrecision" | "chapterId" | "caption"
  >,
  placeLabel: string | null,
): PhotoFormValues {
  return {
    title: photo.title ?? "",
    date: toFuzzyDateFormValues({
      start: photo.dateStart,
      precision: photo.datePrecision,
    }),
    place: placeLabel ?? "",
    chapter: photo.chapterId === null ? "" : String(photo.chapterId),
    caption: photo.caption ?? "",
  };
}
