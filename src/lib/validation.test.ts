import { describe, expect, it } from "vitest";

import { idSchema, parseId, readText } from "./validation";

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
