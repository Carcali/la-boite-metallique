import { describe, expect, it } from "vitest";

import {
  CHAPTER_DESCRIPTION_MAX_LENGTH,
  CHAPTER_TITLE_MAX_LENGTH,
  chapterOrderSchema,
  chapterSchema,
  toChapterFormValues,
} from "./validation";

describe("chapterSchema", () => {
  it("trims the title and squeezes repeated spaces", () => {
    const result = chapterSchema.parse({
      title: "  Vacances   à  la mer ",
      description: "",
    });
    expect(result).toEqual({ title: "Vacances à la mer", description: null });
  });

  it("keeps the description, line breaks included", () => {
    const result = chapterSchema.parse({
      title: "Le mariage",
      description: " Avant la messe.\nPuis le repas. ",
    });
    expect(result.description).toBe("Avant la messe.\nPuis le repas.");
  });

  it("requires a title", () => {
    const result = chapterSchema.safeParse({ title: "   ", description: "" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe(
      "Saisissez le titre du chapitre.",
    );
  });

  it("limits the length of the title and the description", () => {
    expect(
      chapterSchema.safeParse({
        title: "a".repeat(CHAPTER_TITLE_MAX_LENGTH + 1),
        description: "",
      }).success,
    ).toBe(false);
    expect(
      chapterSchema.safeParse({
        title: "Le mariage",
        description: "a".repeat(CHAPTER_DESCRIPTION_MAX_LENGTH + 1),
      }).success,
    ).toBe(false);
  });
});

describe("chapterOrderSchema", () => {
  it("accepts ids, each once", () => {
    expect(chapterOrderSchema.safeParse([3, 1, 2]).success).toBe(true);
  });

  it.each([
    ["an empty list", []],
    ["a repeated id", [1, 2, 1]],
    ["an invalid id", [1, 0]],
    ["a decimal", [1, 2.5]],
    ["text", ["1", "2"]],
  ])("refuses %s", (_case, value) => {
    expect(chapterOrderSchema.safeParse(value).success).toBe(false);
  });
});

describe("toChapterFormValues", () => {
  it("shows an empty description as an empty field", () => {
    expect(
      toChapterFormValues({
        id: 1,
        title: "Le mariage",
        sortOrder: 1,
        description: null,
      }),
    ).toEqual({ title: "Le mariage", description: "" });
  });
});
