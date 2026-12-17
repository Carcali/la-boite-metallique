import { describe, expect, it } from "vitest";

import {
  describePersonLinks,
  formatBirthName,
  formatLifespan,
  formatNickname,
  formatPersonName,
} from "./format";

describe("formatPersonName", () => {
  it("joins the first name and the name in use", () => {
    expect(
      formatPersonName({
        firstName: "Jeanne",
        lastName: "Martin",
        birthName: "Dupont",
      }),
    ).toBe("Jeanne Martin");
  });

  it("falls back on the birth name, then on the first name alone", () => {
    expect(
      formatPersonName({
        firstName: "Jeanne",
        lastName: null,
        birthName: "Dupont",
      }),
    ).toBe("Jeanne Dupont");
    expect(
      formatPersonName({
        firstName: "Jeanne",
        lastName: null,
        birthName: null,
      }),
    ).toBe("Jeanne");
  });
});

describe("formatBirthName", () => {
  const jeanne = {
    firstName: "Jeanne",
    lastName: "Martin",
    birthName: "Dupont",
  };

  it.each([
    ["female", "née Dupont"],
    ["male", "né Dupont"],
    ["unknown", "né·e Dupont"],
  ] as const)("agrees with the sex (%s)", (sex, expected) => {
    expect(formatBirthName({ ...jeanne, sex })).toBe(expected);
  });

  it("is null when the birth name is the name in use, or missing", () => {
    expect(
      formatBirthName({ ...jeanne, birthName: "MARTIN", sex: "female" }),
    ).toBeNull();
    expect(
      formatBirthName({ ...jeanne, birthName: null, sex: "female" }),
    ).toBeNull();
    // Shown as the name itself by formatPersonName.
    expect(
      formatBirthName({ ...jeanne, lastName: null, sex: "female" }),
    ).toBeNull();
  });
});

describe("formatNickname", () => {
  it("adds French quotes", () => {
    expect(formatNickname("Tata Jeanne")).toBe("« Tata Jeanne »");
    expect(formatNickname(null)).toBeNull();
  });
});

describe("describePersonLinks", () => {
  it("counts appearances and family links", () => {
    expect(describePersonLinks({ appearances: 3, relationships: 1 })).toBe(
      "3 apparitions sur des photos et 1 lien familial",
    );
    expect(describePersonLinks({ appearances: 1, relationships: 0 })).toBe(
      "1 apparition sur des photos",
    );
    expect(describePersonLinks({ appearances: 0, relationships: 2 })).toBe(
      "2 liens familiaux",
    );
  });

  it("is null without links", () => {
    expect(
      describePersonLinks({ appearances: 0, relationships: 0 }),
    ).toBeNull();
  });
});

describe("formatLifespan", () => {
  const dates = {
    birthDateStart: null,
    birthDatePrecision: null,
    deathDateStart: null,
    deathDatePrecision: null,
  };

  it("joins birth and death", () => {
    expect(
      formatLifespan({
        birthDateStart: "1932-01-01",
        birthDatePrecision: "year",
        deathDateStart: "2001-03-12",
        deathDatePrecision: "day",
      }),
    ).toBe("1932 – 12 mars 2001");
  });

  it("shows what is known", () => {
    expect(
      formatLifespan({
        ...dates,
        birthDateStart: "1930-01-01",
        birthDatePrecision: "decade",
      }),
    ).toBe("années 1930");
    expect(
      formatLifespan({
        ...dates,
        deathDateStart: "2001-01-01",
        deathDatePrecision: "year",
      }),
    ).toBe("? – 2001");
    expect(formatLifespan(dates)).toBeNull();
  });
});
