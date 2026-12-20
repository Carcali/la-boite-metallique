import { z } from "zod";

import type { Chapter } from "@/db/schema/chapters";
import { idSchema, optionalText, readText } from "@/lib/validation";

/** The form's fields, as typed (always strings). */
export type ChapterFormValues = {
  title: string;
  description: string;
};

export type ChapterFormState = {
  errors?: Partial<Record<keyof ChapterFormValues, string[]>>;
  /** Error about the whole form (chapter deleted meanwhile…). */
  formError?: string;
  /** Values to show again after a validation error. */
  values?: ChapterFormValues;
};

export const CHAPTER_TITLE_MAX_LENGTH = 200;
export const CHAPTER_DESCRIPTION_MAX_LENGTH = 2000;

export const chapterSchema = z.object({
  title: z
    .string()
    // Repeated spaces would let "Vacances  1960" slip past the unique title.
    .transform((value) => value.trim().replace(/\s+/g, " "))
    .pipe(
      z
        .string()
        .min(1, "Saisissez le titre du chapitre.")
        .max(
          CHAPTER_TITLE_MAX_LENGTH,
          `Le titre : ${CHAPTER_TITLE_MAX_LENGTH} caractères maximum.`,
        ),
    ),
  description: optionalText("La description", CHAPTER_DESCRIPTION_MAX_LENGTH),
});

export type ChapterInput = z.infer<typeof chapterSchema>;

export function readChapterForm(formData: FormData): ChapterFormValues {
  return {
    title: readText(formData, "title"),
    description: readText(formData, "description"),
  };
}

/** Fills in the edit form from a stored chapter. */
export function toChapterFormValues(chapter: Chapter): ChapterFormValues {
  return {
    title: chapter.title,
    description: chapter.description ?? "",
  };
}

/** The new order of the chapters: every id once, first chapter first. */
export const chapterOrderSchema = z
  .array(idSchema)
  .min(1)
  .max(1000)
  .refine((ids) => new Set(ids).size === ids.length, {
    message: "Un chapitre apparaît deux fois.",
  });
