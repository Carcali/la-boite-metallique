import { Images, Pencil } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button-link";
import { requireUser } from "@/lib/guards";
import { serializeGallerySearchParams } from "@/lib/photos/search-params";
import { deletePlace } from "@/lib/places/actions";
import { getPlace, getPlaceUsage } from "@/lib/places/queries";
import { describePlaceUsage } from "@/lib/places/usage";
import { canDelete, canEdit } from "@/lib/roles";
import { parseId } from "@/lib/validation";

import { DeletePlaceButton } from "./delete-button";
import styles from "./place.module.scss";

const coordinateFormat = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 6,
});

export async function generateMetadata({
  params,
}: PageProps<"/places/[id]">): Promise<Metadata> {
  // It reads the database too: same check as the page.
  await requireUser();
  const id = parseId((await params).id);
  const place = id ? await getPlace(id) : null;
  return { title: place?.name ?? "Lieu introuvable" };
}

// Read.
export default async function PlacePage({ params }: PageProps<"/places/[id]">) {
  const user = await requireUser();
  const id = parseId((await params).id);
  if (!id) notFound();
  const [place, usage] = await Promise.all([getPlace(id), getPlaceUsage(id)]);
  if (!place) notFound();

  const usageText = describePlaceUsage(usage);
  const position =
    place.latitude !== null && place.longitude !== null
      ? `${coordinateFormat.format(place.latitude)} ; ${coordinateFormat.format(place.longitude)}`
      : null;

  return (
    <>
      <PageHeader
        title={place.name}
        back={{ href: "/places", label: "Tous les lieux" }}
        actions={
          <>
            {usage.photos > 0 && (
              <ButtonLink
                href={serializeGallerySearchParams("/gallery", {
                  place: place.id,
                })}
                variant="secondary"
              >
                <Images aria-hidden size={16} />
                Voir les photos
              </ButtonLink>
            )}
            {canEdit(user.role) && (
              <ButtonLink href={`/places/${place.id}/edit`} variant="secondary">
                <Pencil aria-hidden size={16} />
                Modifier
              </ButtonLink>
            )}
            {canDelete(user.role) && (
              <DeletePlaceButton
                // The id is fixed on the server (CLAUDE.md, rule 6).
                action={deletePlace.bind(null, place.id)}
                placeName={place.name}
                usageText={usageText}
              />
            )}
          </>
        }
      />

      <dl className={styles.details}>
        <div className={styles.item}>
          <dt>Ville</dt>
          <dd>{place.city ?? <Missing />}</dd>
        </div>
        <div className={styles.item}>
          <dt>Pays</dt>
          <dd>{place.country ?? <Missing />}</dd>
        </div>
        <div className={styles.item}>
          <dt>Coordonnées GPS</dt>
          <dd>{position ?? <Missing />}</dd>
        </div>
        <div className={styles.item}>
          <dt>Utilisé par</dt>
          <dd>
            {usageText ?? "Aucune photo ni aucune personne pour l’instant"}
          </dd>
        </div>
      </dl>
    </>
  );
}

function Missing() {
  return <span className={styles.missing}>Non renseigné</span>;
}
