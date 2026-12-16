import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { requireRole } from "@/lib/guards";
import { createPerson } from "@/lib/people/actions";
import { listPlaceOptions } from "@/lib/places/queries";
import { EDITOR_ROLES } from "@/lib/roles";

import { PersonForm } from "../person-form";

export const metadata: Metadata = {
  title: "Nouvelle personne",
};

// Add.
export default async function NewPersonPage() {
  await requireRole(...EDITOR_ROLES);
  const placeOptions = await listPlaceOptions();

  return (
    <>
      <PageHeader
        title="Nouvelle personne"
        back={{ href: "/people", label: "Toutes les personnes" }}
      />
      <PersonForm
        action={createPerson}
        placeLabels={placeOptions.map((option) => option.label)}
        submitLabel="Ajouter la personne"
        cancelHref="/people"
      />
    </>
  );
}
