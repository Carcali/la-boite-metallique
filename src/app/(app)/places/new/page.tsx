import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { requireRole } from "@/lib/guards";
import { createPlace } from "@/lib/places/actions";
import { EDITOR_ROLES } from "@/lib/roles";

import { PlaceForm } from "../place-form";

export const metadata: Metadata = {
  title: "Nouveau lieu",
};

// Add.
export default async function NewPlacePage() {
  await requireRole(...EDITOR_ROLES);

  return (
    <>
      <PageHeader
        title="Nouveau lieu"
        back={{ href: "/places", label: "Tous les lieux" }}
      />
      <PlaceForm
        action={createPlace}
        submitLabel="Ajouter le lieu"
        cancelHref="/places"
      />
    </>
  );
}
