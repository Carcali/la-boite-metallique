// The family tree (/tree) is drawn by the family-chart library. This module
// turns our people and links into its data format, chooses who the tree
// starts from, and writes the inside of each card. Pure functions: tested
// with Vitest, and used on the server (data) and in the browser (cards).

import type { DatePrecision } from "@/lib/dates";
import { formatLifespan, formatPersonName } from "@/lib/people/format";
import type { Sex } from "@/lib/people/validation";
import type { RelationshipType } from "@/lib/relationships/rules";

export type TreePerson = {
  id: number;
  firstName: string;
  lastName: string | null;
  birthName: string | null;
  sex: Sex;
  birthDateStart: string | null;
  birthDatePrecision: DatePrecision | null;
  deathDateStart: string | null;
  deathDatePrecision: DatePrecision | null;
};

export type TreeLink = {
  personAId: number;
  personBId: number;
  type: RelationshipType;
};

/**
 * A person in family-chart's format: ids are strings, and "gender" places
 * the card (M, F). "U" (unknown) is not in the library's type, but it draws
 * such a person with a neutral card ("card-genderless").
 */
export type ChartPerson = {
  id: string;
  data: { gender: "M" | "F" | "U"; name: string; lifespan: string | null };
  rels: { parents: string[]; spouses: string[]; children: string[] };
};

const GENDERS: Record<Sex, ChartPerson["data"]["gender"]> = {
  female: "F",
  male: "M",
  unknown: "U",
};

/**
 * The people of the tree: only those with at least one family link (the
 * others would be alone in it). parent_of fills parents and children; a
 * union fills spouses on both sides.
 */
export function buildChartData(
  people: TreePerson[],
  links: TreeLink[],
): ChartPerson[] {
  const byId = new Map<number, ChartPerson>();
  const entry = (id: number) => byId.get(id);
  for (const person of people) {
    byId.set(person.id, {
      id: String(person.id),
      data: {
        gender: GENDERS[person.sex],
        name: formatPersonName(person),
        lifespan: formatLifespan(person),
      },
      rels: { parents: [], spouses: [], children: [] },
    });
  }

  const linked = new Set<number>();
  for (const link of links) {
    const a = entry(link.personAId);
    const b = entry(link.personBId);
    if (!a || !b) continue;
    if (link.type === "parent_of") {
      a.rels.children.push(b.id);
      b.rels.parents.push(a.id);
    } else {
      a.rels.spouses.push(b.id);
      b.rels.spouses.push(a.id);
    }
    linked.add(link.personAId);
    linked.add(link.personBId);
  }

  return people
    .filter((person) => linked.has(person.id))
    .map((person) => byId.get(person.id)!);
}

/**
 * Who the tree starts from when the URL names nobody: the person with the
 * most descendants (the top of the family), then the oldest, then the first
 * record. Null for an empty tree.
 */
export function pickDefaultPersonId(chartPeople: ChartPerson[]): number | null {
  const byId = new Map(chartPeople.map((person) => [person.id, person]));
  const countDescendants = (id: string): number => {
    // A set: a descendant reached through two children counts once.
    const seen = new Set<string>();
    const stack = [...(byId.get(id)?.rels.children ?? [])];
    while (stack.length > 0) {
      const childId = stack.pop()!;
      if (seen.has(childId)) continue;
      seen.add(childId);
      stack.push(...(byId.get(childId)?.rels.children ?? []));
    }
    return seen.size;
  };

  let best: { id: string; count: number } | null = null;
  for (const person of chartPeople) {
    const count = countDescendants(person.id);
    // Same count: the order of chartPeople decides (oldest first, see queries).
    if (!best || count > best.count) best = { id: person.id, count };
  }
  return best ? Number(best.id) : null;
}

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Text made safe to put in HTML: the library writes cards with innerHTML. */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);
}

/**
 * The inside of a card: a button (reachable with the keyboard) with the name
 * and the life dates. Classes are styled in family-tree.module.scss.
 */
export function renderCardInner(person: Pick<ChartPerson, "data">): string {
  const name = escapeHtml(person.data.name);
  const lifespan = person.data.lifespan
    ? `<span class="tree-card-dates">${escapeHtml(person.data.lifespan)}</span>`
    : "";
  return `<button type="button" class="card-inner tree-card" aria-label="Centrer l’arbre sur ${name}"><span class="tree-card-name">${name}</span>${lifespan}</button>`;
}
