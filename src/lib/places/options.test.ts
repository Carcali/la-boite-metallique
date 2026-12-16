import { describe, expect, it } from "vitest";

import {
  buildPlaceOptions,
  findPlaceOption,
  formatPlaceLabel,
  normalizeLabel,
} from "./options";

describe("formatPlaceLabel", () => {
  it("adds the city to the name", () => {
    expect(
      formatPlaceLabel({ name: "Église Saint-Nizier", city: "Lyon" }),
    ).toBe("Église Saint-Nizier, Lyon");
  });

  it("does not repeat a city that is the name", () => {
    expect(formatPlaceLabel({ name: "Lyon", city: "lyon" })).toBe("Lyon");
    expect(formatPlaceLabel({ name: "Lyon", city: null })).toBe("Lyon");
    expect(formatPlaceLabel({ name: "Lyon", city: " " })).toBe("Lyon");
  });
});

describe("buildPlaceOptions", () => {
  it("numbers the places whose labels are the same", () => {
    expect(
      buildPlaceOptions([
        { id: 1, name: "Mairie", city: "Lyon" },
        { id: 2, name: "Lyon", city: null },
        { id: 7, name: "mairie", city: "Lyon" },
      ]),
    ).toEqual([
      { id: 1, label: "Mairie, Lyon (n° 1)" },
      { id: 2, label: "Lyon" },
      { id: 7, label: "mairie, Lyon (n° 7)" },
    ]);
  });
});

describe("normalizeLabel", () => {
  it("ignores case and extra spaces", () => {
    expect(normalizeLabel("  Église   Saint-Nizier, LYON ")).toBe(
      "église saint-nizier, lyon",
    );
  });
});

describe("findPlaceOption", () => {
  const options = [
    { id: 1, label: "Église Saint-Nizier, Lyon" },
    { id: 2, label: "Lyon" },
  ];

  it("finds the place whose label was typed", () => {
    expect(findPlaceOption(options, " église saint-nizier,  lyon")).toEqual(
      options[0],
    );
  });

  it("is null for a new place", () => {
    expect(findPlaceOption(options, "Villeurbanne")).toBeNull();
    // Part of a label is not the place.
    expect(findPlaceOption(options, "Église Saint-Nizier")).toBeNull();
  });
});
