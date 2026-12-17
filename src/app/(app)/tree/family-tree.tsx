"use client";

// family-chart's own styles (layout of cards and links); the colours come
// from our theme, in family-tree.module.scss.
import "family-chart/styles/family-chart.css";

import type { createChart } from "family-chart";
import { useQueryState } from "nuqs";
import { useEffect, useRef, useState } from "react";

import { renderCardInner, type ChartPerson } from "@/lib/tree/chart-data";
import { treeSearchParams } from "@/lib/tree/search-params";

import styles from "./family-tree.module.scss";
import { TreeToolbar } from "./tree-toolbar";

type Chart = ReturnType<typeof createChart>;
type ChartData = Parameters<typeof createChart>[1];

type FamilyTreeProps = {
  people: ChartPerson[];
  /** Shown when the URL names nobody (or someone not in the tree). */
  defaultPersonId: number;
  /** Labels of the people of the tree, for "Centrer sur…". */
  options: { id: number; label: string }[];
};

// The interactive tree. family-chart draws into a <div> with d3 (outside of
// React): the chart is created once the component is in the page, and fed the
// person to centre on whenever the URL changes. Clicking a card centres the
// tree on that person (?person=12, without asking the server again).
export function FamilyTree({
  people,
  defaultPersonId,
  options,
}: FamilyTreeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<Chart | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [personParam, setPersonParam] = useQueryState(
    "person",
    treeSearchParams.person.withOptions({ history: "push" }),
  );
  const isKnown = (id: number | null) =>
    id !== null && people.some((person) => person.id === String(id));
  const personId = isKnown(personParam) ? personParam! : defaultPersonId;
  const person = people.find((entry) => entry.id === String(personId))!;

  // Create the chart once. The library is loaded here only, so that no other
  // page carries d3 and family-chart.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let isCancelled = false;

    void import("family-chart").then(({ createChart }) => {
      if (isCancelled) return;
      // The library changes the objects it is given: hand it a copy. "U"
      // (unknown sex) is not in its types, but it is drawn (see chart-data.ts).
      const data = structuredClone(people) as unknown as ChartData;
      const chart = createChart(container, data)
        .setTransitionTime(600)
        .setCardXSpacing(230)
        .setCardYSpacing(140)
        .setShowSiblingsOfMain(true)
        .setSingleParentEmptyCard(false);
      chart
        .setCardHtml()
        .setStyle("rect")
        // Our own card content (escaped): see renderCardInner().
        .setCardInnerHtmlCreator((datum) =>
          renderCardInner(datum.data as unknown as ChartPerson),
        )
        .setOnCardClick(
          (_event: MouseEvent, datum: { data: { id: string } }) => {
            void setPersonParam(Number(datum.data.id));
          },
        );
      chart.updateMainId(String(personId)).updateTree({ initial: true });
      chartRef.current = chart;
      setIsReady(true);
    });

    return () => {
      isCancelled = true;
      chartRef.current = null;
      // The library has no "destroy": empty its container.
      container.replaceChildren();
    };
    // Created once per data set: the centred person is handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [people]);

  // Centre on the person named in the URL (card click, "Centrer sur…", back
  // and forward buttons).
  useEffect(() => {
    const chart = chartRef.current;
    if (!isReady || !chart) return;
    if (chart.getMainDatum().id === String(personId)) return;
    chart
      .updateMainId(String(personId))
      .updateTree({ tree_position: "main_to_middle" });
  }, [isReady, personId]);

  return (
    <div className={styles.layout}>
      <TreeToolbar
        person={person}
        options={options}
        onSelect={(id) => void setPersonParam(id)}
      />
      <div
        ref={containerRef}
        // "f3": the class family-chart's styles expect on its container.
        className={`f3 ${styles.chart}`}
        aria-busy={!isReady}
      />
      <p className={styles.help}>
        Faites glisser pour vous déplacer, utilisez la molette ou deux doigts
        pour zoomer. Cliquez sur une personne pour centrer l’arbre sur elle.
      </p>
    </div>
  );
}
