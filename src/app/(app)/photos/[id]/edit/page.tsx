import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { listChapterOptions } from "@/lib/chapters/queries";
import { requireRole } from "@/lib/guards";
import { updatePhoto } from "@/lib/photos/actions";
import { getPhoto } from "@/lib/photos/queries";
import { toPhotoFormValues } from "@/lib/photos/validation";
import { listPlaceOptions } from "@/lib/places/queries";
import { EDITOR_ROLES } from "@/lib/roles";
import { parseId } from "@/lib/validation";

import { PhotoForm } from "./photo-form";

export const metadata: Metadata = {
  title: "Modifier une photo",
};

// Edit. A photo is added by importing its scan (/photos/import), not here.
export default async function EditPhotoPage({
  params,
}: PageProps<"/photos/[id]/edit">) {
  await requireRole(...EDITOR_ROLES);
  const id = parseId((await params).id);
  if (!id) notFound();
  const [photo, placeOptions, chapterOptions] = await Promise.all([
    getPhoto(id),
    listPlaceOptions(),
    listChapterOptions(),
  ]);
  if (!photo) notFound();

  // The place field shows the same label as the suggestions, so that saving
  // without touching it finds the same place again.
  const placeLabel =
    placeOptions.find((option) => option.id === photo.place?.id)?.label ?? null;

  return (
    <>
      <PageHeader
        title={`Modifier « ${photo.label} »`}
        back={{ href: `/photos/${photo.id}`, label: photo.label }}
      />
      <PhotoForm
        // The id is fixed on the server (CLAUDE.md, rule 6).
        action={updatePhoto.bind(null, photo.id)}
        initialValues={toPhotoFormValues(photo, placeLabel)}
        placeLabels={placeOptions.map((option) => option.label)}
        chapterOptions={chapterOptions}
        cancelHref={`/photos/${photo.id}`}
      />
    </>
  );
}
