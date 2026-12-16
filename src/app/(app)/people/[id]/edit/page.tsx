import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { requireRole } from "@/lib/guards";
import { updatePerson } from "@/lib/people/actions";
import { formatPersonName } from "@/lib/people/format";
import { getPerson } from "@/lib/people/queries";
import { toPersonFormValues } from "@/lib/people/validation";
import { listPlaceOptions } from "@/lib/places/queries";
import { EDITOR_ROLES } from "@/lib/roles";
import { parseId } from "@/lib/validation";

import { PersonForm } from "../../person-form";

export const metadata: Metadata = {
  title: "Modifier une fiche",
};

// Edit.
export default async function EditPersonPage({
  params,
}: PageProps<"/people/[id]/edit">) {
  await requireRole(...EDITOR_ROLES);
  const id = parseId((await params).id);
  if (!id) notFound();
  const [person, placeOptions] = await Promise.all([
    getPerson(id),
    listPlaceOptions(),
  ]);
  if (!person) notFound();

  const name = formatPersonName(person);
  // The place fields show the same label as the suggestions, so that saving
  // without touching them finds the same places again.
  const labelOf = (placeId: number | undefined) =>
    placeOptions.find((option) => option.id === placeId)?.label ?? null;

  return (
    <>
      <PageHeader
        title={`Modifier la fiche de ${name}`}
        back={{ href: `/people/${person.id}`, label: name }}
      />
      <PersonForm
        // The id is fixed on the server (CLAUDE.md, rule 6).
        action={updatePerson.bind(null, person.id)}
        initialValues={toPersonFormValues(person, {
          birth: labelOf(person.birthPlace?.id),
          death: labelOf(person.deathPlace?.id),
        })}
        placeLabels={placeOptions.map((option) => option.label)}
        submitLabel="Enregistrer"
        cancelHref={`/people/${person.id}`}
      />
    </>
  );
}
