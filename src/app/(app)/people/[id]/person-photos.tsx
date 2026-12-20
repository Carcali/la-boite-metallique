import Image from "next/image";
import Link from "next/link";
import { useId } from "react";

import { CERTAINTY_LABELS, type Certainty } from "@/lib/appearances/validation";
import { setPortrait } from "@/lib/people/actions";

import styles from "./person-photos.module.scss";
import { PortraitButton } from "./portrait-button";

type PersonPhotosProps = {
  personId: number;
  photos: {
    id: number;
    label: string;
    certainty: Certainty;
    thumbUrl: string;
  }[];
  portraitPhotoId: number | null;
  canEdit: boolean;
};

// The photos the person is identified on. Editors choose the portrait here.
export function PersonPhotos({
  personId,
  photos,
  portraitPhotoId,
  canEdit,
}: PersonPhotosProps) {
  // Unique: the page of another person may be kept in the document too.
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className={styles.section}>
      <h2 id={titleId} className={styles.title}>
        Photos
      </h2>
      {photos.length > 0 ? (
        <ul className={styles.grid}>
          {photos.map((photo) => (
            <li key={photo.id} className={styles.tile}>
              <Link href={`/photos/${photo.id}`} className={styles.link}>
                <Image
                  unoptimized
                  src={photo.thumbUrl}
                  alt={photo.label}
                  width={200}
                  height={200}
                  className={styles.image}
                />
                {/* Already the image's alt text, which names the link. */}
                <span className={styles.label} aria-hidden>
                  {photo.label}
                </span>
              </Link>
              {photo.certainty !== "certain" && (
                <span className={styles.secondary}>
                  Certitude : {CERTAINTY_LABELS[photo.certainty].toLowerCase()}
                </span>
              )}
              {photo.id === portraitPhotoId ? (
                <span className={styles.badge}>Portrait</span>
              ) : (
                canEdit && (
                  <PortraitButton
                    // Both ids are fixed on the server (CLAUDE.md, rule 6).
                    action={setPortrait.bind(null, personId, photo.id)}
                    photoLabel={photo.label}
                  />
                )
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>
          Cette personne n’est identifiée sur aucune photo. On l’ajoute depuis
          la page d’une photo.
        </p>
      )}
    </section>
  );
}
