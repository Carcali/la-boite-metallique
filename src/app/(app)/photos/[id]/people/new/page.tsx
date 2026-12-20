import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { createAppearance } from "@/lib/appearances/actions";
import { listPhotoAppearances } from "@/lib/appearances/queries";
import { requireRole } from "@/lib/guards";
import { listPersonOptions } from "@/lib/people/queries";
import { getPhoto } from "@/lib/photos/queries";
import { EDITOR_ROLES } from "@/lib/roles";
import { parseId } from "@/lib/validation";

import { AddAppearanceForm } from "../appearance-form";

export const metadata: Metadata = {
  title: "Ajouter une personne sur une photo",
};

// Identify someone on a photo.
export default async function NewAppearancePage({
  params,
}: PageProps<"/photos/[id]/people/new">) {
  await requireRole(...EDITOR_ROLES);
  const id = parseId((await params).id);
  if (!id) notFound();
  const [photo, appearances, options] = await Promise.all([
    getPhoto(id),
    listPhotoAppearances(id),
    listPersonOptions(),
  ]);
  if (!photo) notFound();

  // Someone already on the photo is not offered again.
  const identified = new Set(appearances.map(({ personId }) => personId));

  return (
    <>
      <PageHeader
        title="Ajouter une personne sur la photo"
        description={`« ${photo.label} »`}
        back={{ href: `/photos/${photo.id}`, label: photo.label }}
      />
      <AddAppearanceForm
        // The photo is fixed on the server (CLAUDE.md, rule 6).
        action={createAppearance.bind(null, photo.id)}
        personLabels={options
          .filter((option) => !identified.has(option.id))
          .map((option) => option.label)}
        cancelHref={`/photos/${photo.id}`}
      />
    </>
  );
}
