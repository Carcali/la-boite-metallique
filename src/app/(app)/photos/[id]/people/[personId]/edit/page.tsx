import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { updateAppearance } from "@/lib/appearances/actions";
import { getAppearance } from "@/lib/appearances/queries";
import { requireRole } from "@/lib/guards";
import { getPhoto } from "@/lib/photos/queries";
import { EDITOR_ROLES } from "@/lib/roles";
import { parseId } from "@/lib/validation";

import { EditAppearanceForm } from "../../appearance-form";

export const metadata: Metadata = {
  title: "Modifier une identification",
};

// Edit where someone stands on a photo and how sure we are.
export default async function EditAppearancePage({
  params,
}: PageProps<"/photos/[id]/people/[personId]/edit">) {
  await requireRole(...EDITOR_ROLES);
  const { id: photoParam, personId: personParam } = await params;
  const id = parseId(photoParam);
  const personId = parseId(personParam);
  if (!id || !personId) notFound();
  const [photo, appearance] = await Promise.all([
    getPhoto(id),
    getAppearance(id, personId),
  ]);
  if (!photo || !appearance) notFound();

  return (
    <>
      <PageHeader
        title={`Modifier l’identification de ${appearance.name}`}
        description={`Sur la photo « ${photo.label} »`}
        back={{ href: `/photos/${photo.id}`, label: photo.label }}
      />
      <EditAppearanceForm
        // Both ids are fixed on the server (CLAUDE.md, rule 6).
        action={updateAppearance.bind(null, photo.id, personId)}
        initialValues={{
          position: appearance.position ?? "",
          certainty: appearance.certainty,
        }}
        cancelHref={`/photos/${photo.id}`}
      />
    </>
  );
}
