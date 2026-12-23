import { describe, expect, it } from "vitest";

import { getInitials } from "./format";

describe("getInitials", () => {
  it("takes the first letter of the first and last words", () => {
    expect(getInitials("Sylvie K.")).toBe("SK");
    expect(getInitials("Marie Anne Dupont")).toBe("MD");
  });

  it("treats a hyphenated first name as one word", () => {
    expect(getInitials("Jean-Pierre Martin")).toBe("JM");
  });

  it("keeps accents and uppercases", () => {
    expect(getInitials("élise œillet")).toBe("ÉŒ");
  });

  it("gives one letter for a single word", () => {
    expect(getInitials("Testeur")).toBe("T");
  });

  it("ignores spaces and punctuation around the words", () => {
    expect(getInitials("  Olga   (Kouchnareff)  ")).toBe("OK");
  });

  it("falls back to a question mark without any letter", () => {
    expect(getInitials("")).toBe("?");
    expect(getInitials("  42 ")).toBe("?");
  });
});
