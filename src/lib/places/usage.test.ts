import { describe, expect, it } from "vitest";

import { countPlaceUsage, describePlaceUsage } from "./usage";

describe("describePlaceUsage", () => {
  it.each([
    [{ photos: 0, births: 0, deaths: 0 }, null],
    [{ photos: 1, births: 0, deaths: 0 }, "1 photo"],
    [{ photos: 12, births: 0, deaths: 0 }, "12 photos"],
    [{ photos: 0, births: 2, deaths: 1 }, "2 naissances et 1 décès"],
    [{ photos: 12, births: 1, deaths: 3 }, "12 photos, 1 naissance et 3 décès"],
  ])("%o → %s", (usage, expected) => {
    expect(describePlaceUsage(usage)).toBe(expected);
  });
});

describe("countPlaceUsage", () => {
  it("adds every use", () => {
    expect(countPlaceUsage({ photos: 12, births: 1, deaths: 3 })).toBe(16);
  });
});
