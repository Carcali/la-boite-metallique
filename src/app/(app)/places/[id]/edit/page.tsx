import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { requireRole } from "@/lib/guards";
import { updatePlace } from "@/lib/places/actions";
import { getPlace } from "@/lib/places/queries";
import { toPlaceFormValues } from "@/lib/places/validation";
import { EDITOR_ROLES } from "@/lib/roles";
import { parseId } from "@/lib/validation";

import { PlaceForm } from "../../place-form";

export const metadata: Metadata = {
  title: "Modifier un lieu",
};

// Edit.
export default async function EditPlacePage({
  params,
}: PageProps<"/places/[id]/edit">) {
  await requireRole(...EDITOR_ROLES);
  const id = parseId((await params).id);
  if (!id) notFound();
  const place = await getPlace(id);
  if (!place) notFound();

  return (
    <>
      <PageHeader
        title={`Modifier « ${place.name} »`}
        back={{ href: `/places/${place.id}`, label: place.name }}
      />
      <PlaceForm
        // The id is fixed on the server (CLAUDE.md, rule 6).
        action={updatePlace.bind(null, place.id)}
        initialValues={toPlaceFormValues(place)}
        submitLabel="Enregistrer"
        cancelHref={`/places/${place.id}`}
      />
    </>
  );
}
