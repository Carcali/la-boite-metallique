import { Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button-link";
import { listPhotoAppearances } from "@/lib/appearances/queries";
import { listMissingPhotoCriteria } from "@/lib/completion";
import { formatFuzzyDate } from "@/lib/dates";
import { requireUser } from "@/lib/guards";
import {
  completeBackUpload,
  deletePhoto,
  removeBackScan,
  requestBackUpload,
} from "@/lib/photos/actions";
import { describePhotoDeletion, formatAddedBy } from "@/lib/photos/format";
import {
  getPhoto,
  getPhotoDeletionImpact,
  getPhotoScanUrls,
} from "@/lib/photos/queries";
import { canDelete, canEdit } from "@/lib/roles";
import { parseId } from "@/lib/validation";

import { BackScanControls } from "./back-scan-controls";
import { DeletePhotoButton } from "./delete-button";
import { PeopleSection } from "./people-section";
import { PhotoScans } from "./photo-scans";
import styles from "./photo.module.scss";

export async function generateMetadata({
  params,
}: PageProps<"/photos/[id]">): Promise<Metadata> {
  // It reads the database too: same check as the page.
  await requireUser();
  const id = parseId((await params).id);
  const photo = id ? await getPhoto(id) : null;
  return { title: photo ? photo.label : "Photo introuvable" };
}

// Read: the scan (front and back), what is known about it, and who is on it.
export default async function PhotoPage({ params }: PageProps<"/photos/[id]">) {
  const user = await requireUser();
  const id = parseId((await params).id);
  if (!id) notFound();
  const [photo, appearances] = await Promise.all([
    getPhoto(id),
    listPhotoAppearances(id),
  ]);
  if (!photo) notFound();

  const isEditor = canEdit(user.role);
  const isDeleter = canDelete(user.role);
  const [scans, deletionImpact] = await Promise.all([
    getPhotoScanUrls(photo),
    isDeleter ? getPhotoDeletionImpact(photo.id) : null,
  ]);
  const date = formatFuzzyDate({
    start: photo.dateStart,
    precision: photo.datePrecision,
  });
  const missing = listMissingPhotoCriteria({
    ...photo,
    placeId: photo.place?.id ?? null,
    appearanceCount: appearances.length,
  });

  return (
    <>
      <PageHeader
        title={photo.label}
        back={{ href: "/gallery", label: "Galerie" }}
        actions={
          <>
            {isEditor && (
              <ButtonLink href={`/photos/${photo.id}/edit`} variant="secondary">
                <Pencil aria-hidden size={16} />
                Modifier
              </ButtonLink>
            )}
            {deletionImpact && (
              <DeletePhotoButton
                // The id is fixed on the server (CLAUDE.md, rule 6).
                action={deletePhoto.bind(null, photo.id)}
                photoLabel={photo.label}
                description={describePhotoDeletion(deletionImpact)}
              />
            )}
          </>
        }
      />

      <div className={styles.layout}>
        <PhotoScans
          label={photo.label}
          front={{ ...scans.front, width: photo.width, height: photo.height }}
          back={scans.back}
          backControls={
            isEditor && (
              <BackScanControls
                hasBack={scans.back !== null}
                requestUpload={requestBackUpload.bind(null, photo.id)}
                completeUpload={completeBackUpload.bind(null, photo.id)}
                removeAction={removeBackScan.bind(null, photo.id)}
              />
            )
          }
        />

        <div className={styles.side}>
          <dl className={styles.details}>
            <Detail term="Titre">
              {photo.title ?? (
                <Missing>Sans titre : le nom du fichier est affiché</Missing>
              )}
            </Detail>
            <Detail term="Date">{date ?? <Missing>Inconnue</Missing>}</Detail>
            <Detail term="Lieu">
              {photo.place ? (
                <Link href={`/places/${photo.place.id}`}>
                  {photo.place.label}
                </Link>
              ) : (
                <Missing>Inconnu</Missing>
              )}
            </Detail>
            <Detail term="Chapitre">
              {photo.chapter ? (
                <Link href={`/chapters/${photo.chapter.id}`}>
                  {photo.chapter.title}
                </Link>
              ) : (
                <Missing>Sans chapitre</Missing>
              )}
            </Detail>
            <Detail term="Légende">
              <span className={styles.caption}>
                {photo.caption ?? <Missing>Aucune légende</Missing>}
              </span>
            </Detail>
            <Detail term="Complétion">
              {photo.completionScore} %
              {missing.length > 0 && (
                <span className={styles.missingCriteria}>
                  Il manque : {missing.join(", ")}.
                </span>
              )}
            </Detail>
          </dl>
          <p className={styles.origin}>
            Fichier « {photo.originalFilename} ».{" "}
            {formatAddedBy(photo.createdByName, photo.createdAt)}.
          </p>

          <PeopleSection
            photoId={photo.id}
            appearances={appearances}
            canEdit={isEditor}
          />
        </div>
      </div>
    </>
  );
}

function Detail({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className={styles.item}>
      <dt>{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Missing({ children }: { children: string }) {
  return <span className={styles.missing}>{children}</span>;
}
