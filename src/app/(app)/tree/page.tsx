import type { Metadata } from "next";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button-link";
import { requireUser } from "@/lib/guards";
import { buildPersonOptions } from "@/lib/people/options";
import { buildChartData, pickDefaultPersonId } from "@/lib/tree/chart-data";
import { getTreeData } from "@/lib/tree/queries";

import { FamilyTree } from "./family-tree";

export const metadata: Metadata = {
  title: "Arbre généalogique",
};

// The family tree, drawn from the people and their family links. The server
// prepares the data; the drawing happens in the browser (FamilyTree).
export default async function TreePage() {
  await requireUser();
  const { people, links } = await getTreeData();
  const chartPeople = buildChartData(people, links);
  const defaultPersonId = pickDefaultPersonId(chartPeople);

  // "Centrer sur…" offers the people of the tree only.
  const inTree = new Set(chartPeople.map((person) => Number(person.id)));
  const options = buildPersonOptions(
    people.filter((person) => inTree.has(person.id)),
  );

  return (
    <>
      <PageHeader
        title="Arbre généalogique"
        description="Construit à partir des liens familiaux des fiches."
      />
      {defaultPersonId === null ? (
        <EmptyState
          title="L’arbre est encore vide."
          description="Il se dessine à partir des liens familiaux : ajoutez des parents, des enfants ou des unions depuis la fiche d’une personne."
          action={<ButtonLink href="/people">Voir les personnes</ButtonLink>}
        />
      ) : (
        <FamilyTree
          people={chartPeople}
          defaultPersonId={defaultPersonId}
          options={options}
        />
      )}
    </>
  );
}
