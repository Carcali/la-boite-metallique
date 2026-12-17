import { describe, expect, it } from "vitest";

import {
  buildPersonOptions,
  findPersonOption,
  formatPersonLabel,
} from "./options";

const jeanne = {
  id: 1,
  firstName: "Jeanne",
  lastName: "Martin",
  birthName: "Dupont",
  sex: "female" as const,
  birthDateStart: "1932-01-01",
  birthDatePrecision: "year" as const,
};

describe("formatPersonLabel", () => {
  it("adds the birth name and the birth date", () => {
    expect(formatPersonLabel(jeanne)).toBe("Jeanne Martin (née Dupont, 1932)");
  });

  it("is the name alone when nothing else is known", () => {
    expect(
      formatPersonLabel({
        ...jeanne,
        birthName: null,
        birthDateStart: null,
        birthDatePrecision: null,
      }),
    ).toBe("Jeanne Martin");
  });
});

describe("buildPersonOptions", () => {
  it("numbers namesakes", () => {
    const namesake = { ...jeanne, id: 9 };
    expect(buildPersonOptions([jeanne, namesake])).toEqual([
      { id: 1, label: "Jeanne Martin (née Dupont, 1932) (n° 1)" },
      { id: 9, label: "Jeanne Martin (née Dupont, 1932) (n° 9)" },
    ]);
  });
});

describe("findPersonOption", () => {
  it("finds the person whose label was typed", () => {
    const options = buildPersonOptions([jeanne]);
    expect(
      findPersonOption(options, "jeanne martin (née dupont, 1932)"),
    ).toEqual({ id: 1, label: "Jeanne Martin (née Dupont, 1932)" });
    expect(findPersonOption(options, "Jeanne Martin")).toBeNull();
  });
});
