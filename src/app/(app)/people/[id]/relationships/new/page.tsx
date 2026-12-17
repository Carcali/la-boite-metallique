import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { requireRole } from "@/lib/guards";
import { formatPersonName } from "@/lib/people/format";
import { getPerson, listPersonOptions } from "@/lib/people/queries";
import { createRelationship } from "@/lib/relationships/actions";
import {
  RELATIVE_KIND_LABELS,
  relativeKindSchema,
} from "@/lib/relationships/validation";
import { EDITOR_ROLES } from "@/lib/roles";
import { parseId } from "@/lib/validation";

import { RelationshipForm } from "../relationship-form";

export const metadata: Metadata = {
  title: "Ajouter un lien familial",
};

// Add a parent, a child or a union: /people/12/relationships/new?type=parent.
export default async function NewRelationshipPage({
  params,
  searchParams,
}: PageProps<"/people/[id]/relationships/new">) {
  await requireRole(...EDITOR_ROLES);
  const id = parseId((await params).id);
  if (!id) notFound();
  const kind = relativeKindSchema.safeParse((await searchParams).type);
  if (!kind.success) notFound();
  const [person, options] = await Promise.all([
    getPerson(id),
    listPersonOptions(),
  ]);
  if (!person) notFound();

  const name = formatPersonName(person);
  const labels = RELATIVE_KIND_LABELS[kind.data];

  return (
    <>
      <PageHeader
        title={`${labels.add} à ${name}`}
        back={{ href: `/people/${person.id}`, label: name }}
      />
      <RelationshipForm
        // The person and the kind are fixed on the server (CLAUDE.md, rule 6).
        action={createRelationship.bind(null, person.id, kind.data)}
        kind={kind.data}
        personLabels={options
          .filter((option) => option.id !== person.id)
          .map((option) => option.label)}
        submitLabel={labels.add}
        cancelHref={`/people/${person.id}`}
      />
    </>
  );
}
