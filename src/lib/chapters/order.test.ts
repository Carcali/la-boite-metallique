import { describe, expect, it } from "vitest";

import { canSaveOrder, describePhotoCount, toSortOrders } from "./order";

describe("canSaveOrder", () => {
  it("accepts a move made on the stored order", () => {
    expect(
      canSaveOrder({
        storedOrder: [1, 2, 3],
        shownOrder: [1, 2, 3],
        newOrder: [3, 1, 2],
      }),
    ).toBe(true);
  });

  it("refuses when someone else moved a chapter meanwhile", () => {
    expect(
      canSaveOrder({
        storedOrder: [2, 1, 3],
        shownOrder: [1, 2, 3],
        newOrder: [1, 3, 2],
      }),
    ).toBe(false);
  });

  it("refuses when a chapter was added meanwhile", () => {
    expect(
      canSaveOrder({
        storedOrder: [1, 2, 3, 4],
        shownOrder: [1, 2, 3],
        newOrder: [3, 1, 2],
      }),
    ).toBe(false);
  });

  it("refuses when a chapter was deleted meanwhile", () => {
    expect(
      canSaveOrder({
        storedOrder: [1, 3],
        shownOrder: [1, 2, 3],
        newOrder: [2, 1, 3],
      }),
    ).toBe(false);
  });

  it("refuses a new order that is not made of the same chapters", () => {
    expect(
      canSaveOrder({
        storedOrder: [1, 2, 3],
        shownOrder: [1, 2, 3],
        newOrder: [2, 1, 9],
      }),
    ).toBe(false);
    expect(
      canSaveOrder({
        storedOrder: [1, 2, 3],
        shownOrder: [1, 2, 3],
        newOrder: [2, 1],
      }),
    ).toBe(false);
  });
});

describe("toSortOrders", () => {
  it("numbers the chapters from 1, in the new order", () => {
    expect(toSortOrders([7, 3, 5])).toEqual([
      { id: 7, sortOrder: 1 },
      { id: 3, sortOrder: 2 },
      { id: 5, sortOrder: 3 },
    ]);
  });
});

describe("describePhotoCount", () => {
  it.each([
    [0, "Aucune photo"],
    [1, "1 photo"],
    [12, "12 photos"],
  ])("%i → %s", (count, text) => {
    expect(describePhotoCount(count)).toBe(text);
  });
});
