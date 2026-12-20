// Order of the chapters in the book. Pure functions, tested with Vitest.

/**
 * True when a new order can be saved: the page's order (`shownOrder`, before
 * the move) is still the stored one, and the new order only moves those
 * chapters. Otherwise someone else has added, deleted or moved a chapter
 * since the page was loaded, and saving would silently undo their change.
 */
export function canSaveOrder({
  storedOrder,
  shownOrder,
  newOrder,
}: {
  storedOrder: number[];
  shownOrder: number[];
  newOrder: number[];
}): boolean {
  const isUnchanged =
    storedOrder.length === shownOrder.length &&
    storedOrder.every((id, index) => id === shownOrder[index]);
  if (!isUnchanged || newOrder.length !== storedOrder.length) return false;
  const stored = new Set(storedOrder);
  return newOrder.every((id) => stored.has(id));
}

/** The sort_order of each chapter: 1, 2, 3… in the new order. */
export function toSortOrders(
  newOrder: number[],
): { id: number; sortOrder: number }[] {
  return newOrder.map((id, index) => ({ id, sortOrder: index + 1 }));
}

/** "Aucune photo", "1 photo", "12 photos". */
export function describePhotoCount(count: number): string {
  if (count === 0) return "Aucune photo";
  return `${count} photo${count > 1 ? "s" : ""}`;
}
