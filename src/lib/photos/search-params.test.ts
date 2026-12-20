import { describe, expect, it } from "vitest";

import {
  getDecadeRange,
  isGalleryFiltered,
  listDecades,
  loadGallerySearchParams,
  normalizePersonFilter,
  parseDecade,
  serializeGallerySearchParams,
} from "./search-params";

describe("loadGallerySearchParams", () => {
  it("has defaults: every photo, chronological, first page", () => {
    const filters = loadGallerySearchParams("");
    expect(filters).toEqual({
      person: [],
      place: null,
      decade: null,
      chapter: null,
      incomplete: false,
      sort: "date",
      page: 1,
    });
    expect(isGalleryFiltered(filters)).toBe(false);
  });

  it("reads every filter", () => {
    const filters = loadGallerySearchParams(
      "?person=12,15&place=3&decade=1950&chapter=none&incomplete=true&sort=recent&page=2",
    );
    expect(filters).toEqual({
      person: [12, 15],
      place: 3,
      decade: 1950,
      chapter: "none",
      incomplete: true,
      sort: "recent",
      page: 2,
    });
    expect(isGalleryFiltered(filters)).toBe(true);
  });

  it("ignores values that are not ids", () => {
    expect(
      loadGallerySearchParams("?person=12,abc,-3,0&place=x&chapter=4.5&sort=z"),
    ).toMatchObject({ person: [12], place: null, chapter: null, sort: "date" });
  });

  it("writes the URL back", () => {
    expect(
      serializeGallerySearchParams("/gallery", {
        person: [12, 15],
        decade: "none",
        page: 2,
      }),
    ).toBe("/gallery?person=12,15&decade=none&page=2");
  });

  it("leaves default values out", () => {
    expect(
      serializeGallerySearchParams("/gallery", {
        ...loadGallerySearchParams(""),
        page: 1,
      }),
    ).toBe("/gallery");
  });
});

describe("parseDecade", () => {
  it("accepts a decade's first year, or none", () => {
    expect(parseDecade("1950")).toBe(1950);
    expect(parseDecade("none")).toBe("none");
  });

  it.each(["1955", "195", "19500", "1400", "2110", "abcd"])(
    "refuses %s",
    (value) => {
      expect(parseDecade(value)).toBeNull();
    },
  );
});

describe("normalizePersonFilter", () => {
  it("keeps each person once, five at most", () => {
    expect(normalizePersonFilter([3, 1, 3, 2, 5, 6, 7])).toEqual([
      3, 1, 2, 5, 6,
    ]);
  });
});

describe("getDecadeRange", () => {
  it("covers the ten years", () => {
    expect(getDecadeRange(1950)).toEqual({
      start: "1950-01-01",
      end: "1959-12-31",
    });
  });
});

describe("listDecades", () => {
  it("lists the decades between the earliest and the latest date", () => {
    // "vers 1950" ends in 1952; a photo starting in 1938 begins the list.
    expect(listDecades("1938-01-01", "1952-12-31")).toEqual([1930, 1940, 1950]);
    expect(listDecades("1958-06-01", "1958-06-30")).toEqual([1950]);
  });

  it("is empty without dated photos", () => {
    expect(listDecades(null, null)).toEqual([]);
  });
});
