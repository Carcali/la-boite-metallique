import { describe, expect, it } from "vitest";

import {
  appearanceDetailsSchema,
  appearanceSchema,
  type AppearanceFormValues,
} from "./validation";

const form: AppearanceFormValues = {
  mode: "existing",
  person: "",
  firstName: "",
  lastName: "",
  sex: "",
  position: "",
  certainty: "certain",
};

describe("appearanceSchema", () => {
  it("finds an existing person by label", () => {
    expect(
      appearanceSchema.parse({
        ...form,
        person: " Jeanne Martin (1932) ",
        position: " 2e à gauche ",
      }),
    ).toEqual({
      mode: "existing",
      person: "Jeanne Martin (1932)",
      position: "2e à gauche",
      certainty: "certain",
    });
  });

  it("asks to choose a person", () => {
    const result = appearanceSchema.safeParse(form);
    expect(result.error?.issues[0]).toMatchObject({
      path: ["person"],
      message: "Choisissez une personne parmi les fiches proposées.",
    });
  });

  it("creates a new person with a first name and a sex", () => {
    expect(
      appearanceSchema.parse({
        ...form,
        mode: "new",
        firstName: "Pierre",
        sex: "male",
        certainty: "probable",
      }),
    ).toEqual({
      mode: "new",
      firstName: "Pierre",
      lastName: null,
      sex: "male",
      position: null,
      certainty: "probable",
    });
    const missing = appearanceSchema.safeParse({ ...form, mode: "new" });
    expect(missing.error?.issues.map((issue) => issue.path[0])).toEqual([
      "firstName",
      "sex",
    ]);
  });

  it("refuses an unknown mode or certainty", () => {
    expect(appearanceSchema.safeParse({ ...form, mode: "" }).success).toBe(
      false,
    );
    expect(
      appearanceSchema.safeParse({
        ...form,
        person: "Jeanne",
        certainty: "sure",
      }).error?.issues[0].message,
    ).toBe("Choisissez une option.");
  });
});

describe("appearanceDetailsSchema", () => {
  it("validates the position and the certainty", () => {
    expect(
      appearanceDetailsSchema.parse({ position: "", certainty: "unconfirmed" }),
    ).toEqual({ position: null, certainty: "unconfirmed" });
    expect(
      appearanceDetailsSchema.safeParse({
        position: "a".repeat(201),
        certainty: "certain",
      }).error?.issues[0].message,
    ).toBe("La position : 200 caractères maximum.");
  });
});
