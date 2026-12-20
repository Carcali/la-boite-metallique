import { describe, expect, it } from "vitest";

import { EMPTY_FUZZY_DATE_FORM } from "@/lib/dates";

import {
  photoSchema,
  toPhotoFormValues,
  type PhotoFormValues,
} from "./validation";

const empty: PhotoFormValues = {
  title: "",
  date: EMPTY_FUZZY_DATE_FORM,
  place: "",
  chapter: "",
  caption: "",
};

describe("photoSchema", () => {
  it("accepts an empty form: every field is optional", () => {
    expect(photoSchema.parse(empty)).toEqual({
      title: null,
      date: null,
      place: null,
      chapter: null,
      caption: null,
    });
  });

  it("trims texts and turns the date and chapter into stored values", () => {
    expect(
      photoSchema.parse({
        title: "  Mariage de Jeanne ",
        date: { ...EMPTY_FUZZY_DATE_FORM, precision: "year", year: "1958" },
        place: " Lyon ",
        chapter: "12",
        caption: "Devant l’église",
      }),
    ).toEqual({
      title: "Mariage de Jeanne",
      date: { start: "1958-01-01", end: "1958-12-31", precision: "year" },
      place: "Lyon",
      chapter: 12,
      caption: "Devant l’église",
    });
  });

  it.each(["abc", "0", "-3", "1.5", "99999999999"])(
    "refuses the chapter %s",
    (chapter) => {
      const result = photoSchema.safeParse({ ...empty, chapter });
      expect(result.success).toBe(false);
      expect(result.error?.issues[0].message).toBe(
        "Choisissez un chapitre de la liste.",
      );
    },
  );

  it("limits the caption's length", () => {
    const result = photoSchema.safeParse({
      ...empty,
      caption: "a".repeat(1001),
    });
    expect(result.error?.issues[0].message).toBe(
      "La légende : 1000 caractères maximum.",
    );
  });
});

describe("toPhotoFormValues", () => {
  it("fills in the form from a stored photo", () => {
    expect(
      toPhotoFormValues(
        {
          title: null,
          dateStart: "1960-01-01",
          datePrecision: "decade",
          chapterId: 4,
          caption: "Au jardin",
        },
        "Lyon, Rhône",
      ),
    ).toEqual({
      title: "",
      date: { ...EMPTY_FUZZY_DATE_FORM, precision: "decade", decade: "1960" },
      place: "Lyon, Rhône",
      chapter: "4",
      caption: "Au jardin",
    });
  });
});
