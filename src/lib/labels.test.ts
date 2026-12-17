import { describe, expect, it } from "vitest";

import { buildUniqueOptions, findOption, normalizeLabel } from "./labels";

describe("normalizeLabel", () => {
  it("ignores case and extra spaces", () => {
    expect(normalizeLabel("  Église   Saint-Nizier, LYON ")).toBe(
      "église saint-nizier, lyon",
    );
  });
});

describe("buildUniqueOptions", () => {
  it("numbers the rows whose labels are the same", () => {
    expect(
      buildUniqueOptions(
        [
          { id: 1, name: "Jeanne" },
          { id: 2, name: "Paul" },
          { id: 5, name: "jeanne " },
        ],
        (row) => row.name,
      ),
    ).toEqual([
      { id: 1, label: "Jeanne (n° 1)" },
      { id: 2, label: "Paul" },
      { id: 5, label: "jeanne  (n° 5)" },
    ]);
  });
});

describe("findOption", () => {
  const options = [
    { id: 1, label: "Jeanne Martin" },
    { id: 2, label: "Paul Martin" },
  ];

  it("finds the option whose label was typed", () => {
    expect(findOption(options, " jeanne   MARTIN")).toEqual(options[0]);
  });

  it("is null when nothing matches", () => {
    expect(findOption(options, "Jeanne")).toBeNull();
  });
});
