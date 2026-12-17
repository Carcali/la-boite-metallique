import { describe, expect, it } from "vitest";

import {
  buildChartData,
  escapeHtml,
  pickDefaultPersonId,
  renderCardInner,
  type ChartPerson,
  type TreeLink,
  type TreePerson,
} from "./chart-data";

function person(
  id: number,
  firstName: string,
  overrides: Partial<TreePerson> = {},
): TreePerson {
  return {
    id,
    firstName,
    lastName: "Martin",
    birthName: null,
    sex: "unknown",
    birthDateStart: null,
    birthDatePrecision: null,
    deathDateStart: null,
    deathDatePrecision: null,
    ...overrides,
  };
}

const parentOf = (personAId: number, personBId: number): TreeLink => ({
  personAId,
  personBId,
  type: "parent_of",
});

const union = (personAId: number, personBId: number): TreeLink => ({
  personAId,
  personBId,
  type: "union",
});

describe("buildChartData", () => {
  it("fills parents, children and spouses from the links", () => {
    const people = [
      person(1, "Pierre", { sex: "male" }),
      person(2, "Jeanne", { sex: "female" }),
      person(3, "Paul"),
    ];
    const chart = buildChartData(people, [
      union(1, 2),
      parentOf(1, 3),
      parentOf(2, 3),
    ]);

    expect(chart).toEqual([
      {
        id: "1",
        data: { gender: "M", name: "Pierre Martin", lifespan: null },
        rels: { parents: [], spouses: ["2"], children: ["3"] },
      },
      {
        id: "2",
        data: { gender: "F", name: "Jeanne Martin", lifespan: null },
        rels: { parents: [], spouses: ["1"], children: ["3"] },
      },
      {
        id: "3",
        data: { gender: "U", name: "Paul Martin", lifespan: null },
        rels: { parents: ["1", "2"], spouses: [], children: [] },
      },
    ]);
  });

  it("leaves out people without any family link", () => {
    const people = [
      person(1, "Pierre"),
      person(2, "Jeanne"),
      person(3, "Paul"),
    ];
    const chart = buildChartData(people, [parentOf(1, 3)]);
    expect(chart.map((entry) => entry.id)).toEqual(["1", "3"]);
  });

  it("keeps the order of the people (oldest first)", () => {
    const people = [person(5, "Aînée"), person(2, "Cadet")];
    const chart = buildChartData(people, [parentOf(2, 5)]);
    expect(chart.map((entry) => entry.id)).toEqual(["5", "2"]);
  });

  it("writes the life dates on the card", () => {
    const people = [
      person(1, "Pierre", {
        birthDateStart: "1932-01-01",
        birthDatePrecision: "year",
        deathDateStart: "2001-01-01",
        deathDatePrecision: "year",
      }),
      person(2, "Paul"),
    ];
    const [pierre] = buildChartData(people, [parentOf(1, 2)]);
    expect(pierre.data.lifespan).toBe("1932 – 2001");
  });

  it("ignores a link to someone who is not in the list", () => {
    const chart = buildChartData([person(1, "Pierre")], [parentOf(1, 99)]);
    expect(chart).toEqual([]);
  });

  it("returns an empty tree when there are no links", () => {
    expect(buildChartData([person(1, "Pierre")], [])).toEqual([]);
  });
});

describe("pickDefaultPersonId", () => {
  const chartOf = (people: TreePerson[], links: TreeLink[]) =>
    buildChartData(people, links);

  it("chooses the person with the most descendants", () => {
    // 2 → 3 → 4: 2 has two descendants, 1 (parent of 5 only) has one.
    const chart = chartOf(
      [
        person(1, "A"),
        person(2, "B"),
        person(3, "C"),
        person(4, "D"),
        person(5, "E"),
      ],
      [parentOf(1, 5), parentOf(2, 3), parentOf(3, 4)],
    );
    expect(pickDefaultPersonId(chart)).toBe(2);
  });

  it("keeps the first person (the oldest) on a tie", () => {
    // A couple: both have the same child.
    const chart = chartOf(
      [person(7, "Grand-père"), person(3, "Grand-mère"), person(9, "Fils")],
      [union(3, 7), parentOf(7, 9), parentOf(3, 9)],
    );
    expect(pickDefaultPersonId(chart)).toBe(7);
  });

  it("counts once a descendant reached through two children", () => {
    // 1 → 2 and 1 → 3, both parents of 4: 1 has 3 descendants, not 4.
    // 10 → 11 → 12 → 13 has 3 too, and comes after: 1 stays first.
    const chart = chartOf(
      [
        person(1, "A"),
        person(2, "B"),
        person(3, "C"),
        person(4, "D"),
        person(10, "E"),
        person(11, "F"),
        person(12, "G"),
        person(13, "H"),
      ],
      [
        parentOf(1, 2),
        parentOf(1, 3),
        parentOf(2, 4),
        parentOf(3, 4),
        parentOf(10, 11),
        parentOf(11, 12),
        parentOf(12, 13),
      ],
    );
    expect(pickDefaultPersonId(chart)).toBe(1);

    // One more generation under 13: now 10 has 4 descendants and wins.
    const longer = chartOf(
      [
        person(1, "A"),
        person(2, "B"),
        person(3, "C"),
        person(4, "D"),
        person(10, "E"),
        person(11, "F"),
        person(12, "G"),
        person(13, "H"),
        person(14, "I"),
      ],
      [
        parentOf(1, 2),
        parentOf(1, 3),
        parentOf(2, 4),
        parentOf(3, 4),
        parentOf(10, 11),
        parentOf(11, 12),
        parentOf(12, 13),
        parentOf(13, 14),
      ],
    );
    expect(pickDefaultPersonId(longer)).toBe(10);
  });

  it("returns null for an empty tree", () => {
    expect(pickDefaultPersonId([])).toBeNull();
  });
});

describe("escapeHtml", () => {
  it("escapes the characters that matter in HTML", () => {
    expect(escapeHtml(`<b>"Tom" & 'Jerry'</b>`)).toBe(
      "&lt;b&gt;&quot;Tom&quot; &amp; &#39;Jerry&#39;&lt;/b&gt;",
    );
  });

  it("leaves accents and ordinary text alone", () => {
    expect(escapeHtml("Hélène Lefèvre")).toBe("Hélène Lefèvre");
  });
});

describe("renderCardInner", () => {
  const card = (
    name: string,
    lifespan: string | null,
  ): Pick<ChartPerson, "data"> => ({
    data: { gender: "F", name, lifespan },
  });

  it("writes a button with the name and the life dates", () => {
    expect(renderCardInner(card("Jeanne Martin", "1932 – 2001"))).toBe(
      '<button type="button" class="card-inner tree-card" aria-label="Centrer l’arbre sur Jeanne Martin">' +
        '<span class="tree-card-name">Jeanne Martin</span>' +
        '<span class="tree-card-dates">1932 – 2001</span></button>',
    );
  });

  it("leaves out the dates when they are unknown", () => {
    const html = renderCardInner(card("Jeanne Martin", null));
    expect(html).not.toContain("tree-card-dates");
  });

  it("escapes the name, in the text and in the label", () => {
    const html = renderCardInner(card('<script>alert("x")</script>', null));
    expect(html).not.toContain("<script>");
    expect(html).toContain(
      'aria-label="Centrer l’arbre sur &lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;"',
    );
  });
});
