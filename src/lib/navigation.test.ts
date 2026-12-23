import { describe, expect, it } from "vitest";

import { isInSection } from "./navigation";

describe("isInSection", () => {
  it("matches the section itself and the pages below it", () => {
    expect(isInSection("/people", ["/people"])).toBe(true);
    expect(isInSection("/people/12/edit", ["/people"])).toBe(true);
  });

  it("matches any of several sections", () => {
    expect(isInSection("/photos/3", ["/gallery", "/photos"])).toBe(true);
  });

  it("does not match a path that only starts with the same letters", () => {
    expect(isInSection("/placesx", ["/places"])).toBe(false);
    expect(isInSection("/", ["/places"])).toBe(false);
  });

  it("matches nothing without sections", () => {
    expect(isInSection("/gallery", [])).toBe(false);
  });
});
