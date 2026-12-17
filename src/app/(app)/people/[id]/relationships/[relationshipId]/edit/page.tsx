import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { toFuzzyDateFormValues } from "@/lib/dates";
import { requireRole } from "@/lib/guards";
import { formatPersonName } from "@/lib/people/format";
import { getPerson } from "@/lib/people/queries";
import { updateUnionDate } from "@/lib/relationships/actions";
import { getRelationship } from "@/lib/relationships/queries";
import { EDITOR_ROLES } from "@/lib/roles";
import { parseId } from "@/lib/validation";

import { UnionDateForm } from "./union-date-form";

export const metadata: Metadata = {
  title: "Modifier une union",
};

// Edit the date of a union, from one of the two people's pages.
export default async function EditUnionPage({
  params,
}: PageProps<"/people/[id]/relationships/[relationshipId]/edit">) {
  await requireRole(...EDITOR_ROLES);
  const { id: rawId, relationshipId: rawRelationshipId } = await params;
  const id = parseId(rawId);
  const relationshipId = parseId(rawRelationshipId);
  if (!id || !relationshipId) notFound();

  const relationship = await getRelationship(relationshipId);
  // Only a union has a date, and it must be one of this person's links.
  if (
    !relationship ||
    relationship.type !== "union" ||
    (relationship.personAId !== id && relationship.personBId !== id)
  ) {
    notFound();
  }
  const partnerId =
    relationship.personAId === id
      ? relationship.personBId
      : relationship.personAId;
  const [person, partner] = await Promise.all([
    getPerson(id),
    getPerson(partnerId),
  ]);
  if (!person || !partner) notFound();

  const name = formatPersonName(person);

  return (
    <>
      <PageHeader
        title={`Union de ${name} et ${formatPersonName(partner)}`}
        back={{ href: `/people/${person.id}`, label: name }}
      />
      <UnionDateForm
        // Both ids are fixed on the server (CLAUDE.md, rule 6).
        action={updateUnionDate.bind(null, person.id, relationship.id)}
        initialDate={toFuzzyDateFormValues({
          start: relationship.dateStart,
          precision: relationship.datePrecision,
        })}
        cancelHref={`/people/${person.id}`}
      />
    </>
  );
}
