import { Pencil, UserPlus } from "lucide-react";
import Link from "next/link";
import { useId } from "react";

import { ButtonLink } from "@/components/ui/button-link";
import { deleteAppearance } from "@/lib/appearances/actions";
import type { PhotoAppearance } from "@/lib/appearances/queries";
import { CERTAINTY_LABELS } from "@/lib/appearances/validation";

import styles from "./people-section.module.scss";
import { RemoveAppearanceButton } from "./remove-appearance-button";

type PeopleSectionProps = {
  photoId: number;
  appearances: PhotoAppearance[];
  canEdit: boolean;
};

// Who is on the photo, where and how sure we are. Editors add, edit and
// remove people from here.
export function PeopleSection({
  photoId,
  appearances,
  canEdit,
}: PeopleSectionProps) {
  // Unique: the page of another photo may be kept in the document too.
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className={styles.section}>
      <h2 id={titleId} className={styles.title}>
        Personnes sur la photo
      </h2>
      {appearances.length > 0 ? (
        <ul className={styles.list}>
          {appearances.map((appearance) => (
            <li key={appearance.personId} className={styles.item}>
              <div className={styles.identity}>
                <Link
                  href={`/people/${appearance.personId}`}
                  className={styles.name}
                >
                  {appearance.name}
                </Link>
                <span className={styles.secondary}>
                  {[
                    appearance.position,
                    `Certitude : ${CERTAINTY_LABELS[appearance.certainty].toLowerCase()}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </div>
              {canEdit && (
                <div className={styles.actions}>
                  <ButtonLink
                    href={`/photos/${photoId}/people/${appearance.personId}/edit`}
                    variant="ghost"
                    size="sm"
                    aria-label={`Modifier l’identification de ${appearance.name}`}
                  >
                    <Pencil aria-hidden size={14} />
                    Modifier
                  </ButtonLink>
                  <RemoveAppearanceButton
                    // Both ids are fixed on the server (CLAUDE.md, rule 6).
                    action={deleteAppearance.bind(
                      null,
                      photoId,
                      appearance.personId,
                    )}
                    personName={appearance.name}
                    isPortrait={appearance.isPortrait}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>
          Personne n’est encore identifié sur cette photo.
        </p>
      )}
      {canEdit && (
        <ButtonLink
          href={`/photos/${photoId}/people/new`}
          variant="secondary"
          className={styles.add}
        >
          <UserPlus aria-hidden size={16} />
          Ajouter une personne
        </ButtonLink>
      )}
    </section>
  );
}
