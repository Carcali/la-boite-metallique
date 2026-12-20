import { describe, expect, it } from "vitest";

import {
  computePersonCompletion,
  computePhotoCompletion,
  getPersonStatus,
  listMissingPersonCriteria,
  listMissingPhotoCriteria,
  PERSON_COMPLETION_WEIGHTS,
  PHOTO_COMPLETION_WEIGHTS,
  type PersonCompletionInput,
  type PhotoCompletionInput,
} from "./completion";

const sum = (weights: Record<string, number>) =>
  Object.values(weights).reduce((total, weight) => total + weight, 0);

it("weights add up to 100", () => {
  expect(sum(PHOTO_COMPLETION_WEIGHTS)).toBe(100);
  expect(sum(PERSON_COMPLETION_WEIGHTS)).toBe(100);
});

describe("computePhotoCompletion", () => {
  const empty: PhotoCompletionInput = {
    title: null,
    dateStart: null,
    placeId: null,
    caption: null,
    appearanceCount: 0,
  };
  const full: PhotoCompletionInput = {
    title: "Mariage de Jeanne",
    dateStart: "1958-06-12",
    placeId: 1,
    caption: "Devant l'église",
    appearanceCount: 1,
  };

  it("gives 0 to an empty photo and 100 to a complete one", () => {
    expect(computePhotoCompletion(empty)).toBe(0);
    expect(computePhotoCompletion(full)).toBe(100);
  });

  it("adds the weight of each criterion", () => {
    expect(computePhotoCompletion({ ...empty, title: "Titre" })).toBe(10);
    expect(computePhotoCompletion({ ...empty, dateStart: "1958-01-01" })).toBe(
      25,
    );
    expect(computePhotoCompletion({ ...empty, placeId: 3 })).toBe(20);
    expect(computePhotoCompletion({ ...empty, caption: "Légende" })).toBe(20);
    expect(computePhotoCompletion({ ...empty, appearanceCount: 1 })).toBe(25);
  });

  it("ignores blank text", () => {
    expect(computePhotoCompletion({ ...empty, title: "  ", caption: "" })).toBe(
      0,
    );
  });

  it("counts appearances once, whatever their number", () => {
    expect(computePhotoCompletion({ ...empty, appearanceCount: 7 })).toBe(25);
  });
});

describe("computePersonCompletion", () => {
  const minimal: PersonCompletionInput = {
    firstName: "Jeanne",
    lastName: null,
    birthDateStart: null,
    portraitPhotoId: null,
    appearanceCount: 0,
  };
  const full: PersonCompletionInput = {
    firstName: "Jeanne",
    lastName: "Martin",
    birthDateStart: "1932-03-04",
    portraitPhotoId: 12,
    appearanceCount: 3,
  };

  it("gives 20 points to a person with a first name only", () => {
    expect(computePersonCompletion(minimal)).toBe(20);
  });

  it("gives 100 to a complete person", () => {
    expect(computePersonCompletion(full)).toBe(100);
  });

  it("loses the photo points without any appearance", () => {
    expect(computePersonCompletion({ ...full, appearanceCount: 0 })).toBe(80);
  });
});

describe("getPersonStatus", () => {
  it("is complete at 100 only", () => {
    expect(getPersonStatus(100)).toBe("complete");
    expect(getPersonStatus(80)).toBe("incomplete");
    expect(getPersonStatus(0)).toBe("incomplete");
  });
});

describe("listMissingPersonCriteria", () => {
  it("lists every missing criterion, in French", () => {
    expect(
      listMissingPersonCriteria({
        firstName: "Jeanne",
        lastName: " ",
        birthDateStart: null,
        portraitPhotoId: null,
        appearanceCount: 0,
      }),
    ).toEqual(["nom", "date de naissance", "au moins une photo", "portrait"]);
  });

  it("is empty for a complete person", () => {
    expect(
      listMissingPersonCriteria({
        firstName: "Jeanne",
        lastName: "Martin",
        birthDateStart: "1932-03-04",
        portraitPhotoId: 12,
        appearanceCount: 1,
      }),
    ).toEqual([]);
  });
});

describe("listMissingPhotoCriteria", () => {
  it("lists every missing criterion, in French", () => {
    expect(
      listMissingPhotoCriteria({
        title: "  ",
        dateStart: "1958-01-01",
        placeId: null,
        caption: null,
        appearanceCount: 0,
      }),
    ).toEqual(["titre", "lieu", "au moins une personne", "légende"]);
  });

  it("is empty for a documented photo", () => {
    expect(
      listMissingPhotoCriteria({
        title: "Mariage de Jeanne",
        dateStart: "1958-06-12",
        placeId: 3,
        caption: "Devant l’église",
        appearanceCount: 2,
      }),
    ).toEqual([]);
  });
});
