import { Upload } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button-link";
import { requireUser } from "@/lib/guards";
import { listRecentPhotos, RECENT_PHOTOS_LIMIT } from "@/lib/photos/queries";
import { canEdit } from "@/lib/roles";

import styles from "./gallery.module.scss";

/** Thumbnails loaded at once (about the first two rows on a wide screen). */
const EAGER_THUMBNAILS = 12;

export const metadata: Metadata = {
  title: "Galerie",
};

// Browse, first version: the latest imported photos. The justified grid,
// filters, pages and the viewer come with the next step (feat/photos).
export default async function GalleryPage() {
  const user = await requireUser();
  const photos = await listRecentPhotos();
  const importButton = canEdit(user.role) && (
    <ButtonLink href="/photos/import">
      <Upload aria-hidden size={16} />
      Importer des scans
    </ButtonLink>
  );

  return (
    <>
      <PageHeader
        title="Galerie"
        description={`Les ${RECENT_PHOTOS_LIMIT} dernières photos importées.`}
        actions={importButton}
      />
      {photos.length === 0 ? (
        <EmptyState
          title="Aucune photo pour l’instant."
          description="Les scans importés apparaîtront ici."
          action={importButton}
        />
      ) : (
        <ul className={styles.grid} aria-label="Dernières photos">
          {photos.map((photo, index) => (
            <li key={photo.id}>
              <Link href={`/photos/${photo.id}`} className={styles.tile}>
                <Image
                  // Thumbnails are made at import (400 px WebP) and served by a
                  // signed URL: no Next.js optimisation on top.
                  unoptimized
                  // The first rows are on screen at once: no lazy loading for them.
                  loading={index < EAGER_THUMBNAILS ? "eager" : "lazy"}
                  src={photo.thumbUrl}
                  alt={photo.label}
                  width={photo.width}
                  height={photo.height}
                  className={styles.image}
                />
                {/* Already the image's alt text, which names the link. */}
                <span className={styles.label} aria-hidden>
                  {photo.label}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
