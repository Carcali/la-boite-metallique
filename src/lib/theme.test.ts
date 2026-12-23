import { describe, expect, it } from "vitest";

import { isTheme, resolveTheme } from "./theme";

describe("resolveTheme", () => {
  it("keeps the theme chosen, whatever the system's", () => {
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("light", true)).toBe("light");
  });

  it("follows the system without a valid choice", () => {
    expect(resolveTheme(undefined, true)).toBe("dark");
    expect(resolveTheme(null, false)).toBe("light");
    expect(resolveTheme("sepia", true)).toBe("dark");
  });
});

describe("isTheme", () => {
  it("accepts light and dark only", () => {
    expect(isTheme("light")).toBe(true);
    expect(isTheme("dark")).toBe(true);
    expect(isTheme("Dark")).toBe(false);
    expect(isTheme(1)).toBe(false);
  });
});
