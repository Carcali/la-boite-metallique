// Suggestions offered in a text field (a place, a person…): the user picks a
// label, and the server finds the row back from that label. Each label must
// therefore point to one row only.

/** A row offered in the suggestions. */
export type LabelOption = { id: number; label: string };

/** Comparison key: case, surrounding spaces and repeated spaces are ignored. */
export function normalizeLabel(label: string): string {
  return label.trim().replace(/\s+/g, " ").toLocaleLowerCase("fr");
}

/**
 * One option per row. Rows with the same label get their number
 * ("Mairie, Lyon (n° 12)"), so that each label points to one row only.
 */
export function buildUniqueOptions<T extends { id: number }>(
  rows: T[],
  formatLabel: (row: T) => string,
): LabelOption[] {
  const labels = rows.map((row) => formatLabel(row));
  const counts = new Map<string, number>();
  for (const label of labels) {
    const key = normalizeLabel(label);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return rows.map((row, index) => {
    const label = labels[index];
    const isDuplicate = (counts.get(normalizeLabel(label)) ?? 0) > 1;
    return {
      id: row.id,
      label: isDuplicate ? `${label} (n° ${row.id})` : label,
    };
  });
}

/** The option whose label is the typed text, or null. */
export function findOption(
  options: LabelOption[],
  typed: string,
): LabelOption | null {
  const key = normalizeLabel(typed);
  return options.find((option) => normalizeLabel(option.label) === key) ?? null;
}
