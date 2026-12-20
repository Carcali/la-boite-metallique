import { describe, expect, it } from "vitest";

import {
  describePhotoDeletion,
  fitWithin,
  formatAddedBy,
  getPhotoLabel,
  joinNames,
} from "./format";

describe("getPhotoLabel", () => {
  it("prefers the title", () => {
    expect(
      getPhotoLabel({ title: "Mariage", originalFilename: "scan-001.jpg" }),
    ).toBe("Mariage");
  });

  it("falls back on the file name", () => {
    expect(
      getPhotoLabel({ title: null, originalFilename: "scan-001.jpg" }),
    ).toBe("scan-001.jpg");
  });
});

describe("formatAddedBy", () => {
  it("gives the day in France", () => {
    // 23:30 in UTC is already the next day in Paris.
    expect(formatAddedBy("Julien", new Date("2026-12-19T23:30:00Z"))).toBe(
      "Ajoutée par Julien le 20 décembre 2026",
    );
  });
});

describe("joinNames", () => {
  it("joins with commas and « et »", () => {
    expect(joinNames([])).toBe("");
    expect(joinNames(["Jeanne"])).toBe("Jeanne");
    expect(joinNames(["Jeanne", "Pierre"])).toBe("Jeanne et Pierre");
    expect(joinNames(["Jeanne", "Pierre", "Paul"])).toBe(
      "Jeanne, Pierre et Paul",
    );
  });
});

describe("describePhotoDeletion", () => {
  const files =
    "La photo et ses fichiers (recto, verso, miniatures) seront définitivement supprimés.";

  it("says only the files go when nothing is linked", () => {
    expect(describePhotoDeletion({ appearanceCount: 0, portraitOf: [] })).toBe(
      files,
    );
  });

  it("names what goes with the photo", () => {
    expect(
      describePhotoDeletion({ appearanceCount: 1, portraitOf: ["Jeanne"] }),
    ).toBe(
      `${files} La personne identifiée sera retirée de la photo ; sa fiche est conservée. La fiche de Jeanne perd son portrait.`,
    );
    expect(
      describePhotoDeletion({
        appearanceCount: 3,
        portraitOf: ["Jeanne", "Pierre"],
      }),
    ).toBe(
      `${files} Les 3 personnes identifiées seront retirées de la photo ; leurs fiches sont conservées. Les fiches de Jeanne et Pierre perdent leur portrait.`,
    );
  });
});

describe("fitWithin", () => {
  it("shrinks the longest side to the limit", () => {
    expect(fitWithin(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(2000, 3000, 1600)).toEqual({ width: 1067, height: 1600 });
  });

  it("never enlarges a small image", () => {
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });
});
