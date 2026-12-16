import { describe, expect, it } from "vitest";

import { idSchema, optionalText, parseId, readText } from "./validation";

describe("parseId", () => {
  it("reads a valid id", () => {
    expect(parseId("12")).toBe(12);
  });

  it.each(["", "0", "-1", "1.5", "12abc", " 12", "1e3", "2147483648"])(
    "refuses %j",
    (value) => {
      expect(parseId(value)).toBeNull();
    },
  );
});

describe("idSchema", () => {
  it("refuses what is not a positive integer", () => {
    expect(idSchema.safeParse(3).success).toBe(true);
    expect(idSchema.safeParse("3").success).toBe(false);
    expect(idSchema.safeParse(0).success).toBe(false);
  });
});

describe("readText", () => {
  it("reads text fields, and anything else as an empty string", () => {
    const formData = new FormData();
    formData.set("name", "Lyon");
    formData.set("file", new Blob(["x"]));
    expect(readText(formData, "name")).toBe("Lyon");
    expect(readText(formData, "file")).toBe("");
    expect(readText(formData, "missing")).toBe("");
  });
});

describe("optionalText", () => {
  const schema = optionalText("La ville", 5);

  it("trims the text", () => {
    expect(schema.parse("  Lyon ")).toBe("Lyon");
  });

  it("turns an empty or blank text into null", () => {
    expect(schema.parse("")).toBeNull();
    expect(schema.parse("   ")).toBeNull();
  });

  it("refuses a text that is too long, with the field's name", () => {
    const result = schema.safeParse("Villeurbanne");
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe(
      "La ville : 5 caractères maximum.",
    );
  });
});
