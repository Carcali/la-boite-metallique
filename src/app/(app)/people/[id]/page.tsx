import { Images, Network, Pencil } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button-link";
import { listMissingPersonCriteria } from "@/lib/completion";
import { formatFuzzyDate } from "@/lib/dates";
import { requireUser } from "@/lib/guards";
import { deletePerson } from "@/lib/people/actions";
import {
  describePersonLinks,
  formatBirthName,
  formatNickname,
  formatPersonName,
} from "@/lib/people/format";
import { getPerson, getPersonLinks } from "@/lib/people/queries";
import { getPortrait, listPersonPhotos } from "@/lib/photos/queries";
import { serializeGallerySearchParams } from "@/lib/photos/search-params";
import { getFamily } from "@/lib/relationships/queries";
import { SEX_LABELS } from "@/lib/people/validation";
import { canDelete, canEdit } from "@/lib/roles";
import { serializeTreeSearchParams } from "@/lib/tree/search-params";
import { parseId } from "@/lib/validation";

import { DeletePersonButton } from "./delete-button";
import { FamilySection } from "./family-section";
import { PersonPhotos } from "./person-photos";
import styles from "./person.module.scss";

export async function generateMetadata({
  params,
}: PageProps<"/people/[id]">): Promise<Metadata> {
  // It reads the database too: same check as the page.
  await requireUser();
  const id = parseId((await params).id);
  const person = id ? await getPerson(id) : null;
  return { title: person ? formatPersonName(person) : "Fiche introuvable" };
}

// Read.
export default async function PersonPage({
  params,
}: PageProps<"/people/[id]">) {
  const user = await requireUser();
  const id = parseId((await params).id);
  if (!id) notFound();
  const [person, links, family, photos] = await Promise.all([
    getPerson(id),
    getPersonLinks(id),
    getFamily(id),
    listPersonPhotos(id),
  ]);
  if (!person) notFound();
  const portrait = person.portraitPhotoId
    ? await getPortrait(person.portraitPhotoId)
    : null;

  const name = formatPersonName(person);
  const subtitle = [formatBirthName(person), formatNickname(person.nickname)]
    .filter(Boolean)
    .join(" · ");
  const missing = listMissingPersonCriteria({
    ...person,
    appearanceCount: links.appearances,
  });
  const birthDate = formatFuzzyDate({
    start: person.birthDateStart,
    precision: person.birthDatePrecision,
  });
  const deathDate = formatFuzzyDate({
    start: person.deathDateStart,
    precision: person.deathDatePrecision,
  });

  return (
    <>
      <PageHeader
        title={name}
        description={subtitle || undefined}
        back={{ href: "/people", label: "Toutes les personnes" }}
        actions={
          <>
            {photos.length > 0 && (
              <ButtonLink
                href={serializeGallerySearchParams("/gallery", {
                  person: [person.id],
                })}
                variant="secondary"
              >
                <Images aria-hidden size={16} />
                Voir les photos
              </ButtonLink>
            )}
            {/* Only someone with a family link is in the tree. */}
            {links.relationships > 0 && (
              <ButtonLink
                href={serializeTreeSearchParams("/tree", { person: person.id })}
                variant="secondary"
              >
                <Network aria-hidden size={16} />
                Voir dans l’arbre
              </ButtonLink>
            )}
            {canEdit(user.role) && (
              <ButtonLink
                href={`/people/${person.id}/edit`}
                variant="secondary"
              >
                <Pencil aria-hidden size={16} />
                Modifier
              </ButtonLink>
            )}
            {canDelete(user.role) && (
              <DeletePersonButton
                // The id is fixed on the server (CLAUDE.md, rule 6).
                action={deletePerson.bind(null, person.id)}
                personName={name}
                linksText={describePersonLinks(links)}
              />
            )}
          </>
        }
      />

      {portrait && (
        <Image
          unoptimized
          src={portrait.thumbUrl}
          alt={`Portrait de ${name}`}
          width={160}
          height={160}
          className={styles.portrait}
        />
      )}

      <dl className={styles.details}>
        <div className={styles.item}>
          <dt>Naissance</dt>
          <dd>
            <Event
              date={birthDate}
              place={person.birthPlace}
              empty="Date et lieu inconnus"
            />
          </dd>
        </div>
        <div className={styles.item}>
          <dt>Décès</dt>
          <dd>
            <Event
              date={deathDate}
              place={person.deathPlace}
              empty="Non renseigné"
            />
          </dd>
        </div>
        <div className={styles.item}>
          <dt>Métier</dt>
          <dd>{person.job ?? <Missing>Non renseigné</Missing>}</dd>
        </div>
        <div className={styles.item}>
          <dt>Sexe</dt>
          <dd>{SEX_LABELS[person.sex]}</dd>
        </div>
        <div className={`${styles.item} ${styles.wide}`}>
          <dt>Complétion de la fiche</dt>
          <dd>
            {person.completionScore} %
            {missing.length > 0 && (
              <span className={styles.missingCriteria}>
                Il manque : {missing.join(", ")}.
              </span>
            )}
          </dd>
        </div>
        <div className={`${styles.item} ${styles.wide}`}>
          <dt>Notes</dt>
          <dd className={styles.notes}>
            {person.notes ?? <Missing>Aucune note</Missing>}
          </dd>
        </div>
      </dl>

      <PersonPhotos
        personId={person.id}
        photos={photos}
        portraitPhotoId={person.portraitPhotoId}
        canEdit={canEdit(user.role)}
      />

      <FamilySection
        personId={person.id}
        personName={name}
        family={family}
        canEdit={canEdit(user.role)}
      />
    </>
  );
}

function Event({
  date,
  place,
  empty,
}: {
  date: string | null;
  place: { id: number; label: string } | null;
  empty: string;
}) {
  if (!date && !place) return <Missing>{empty}</Missing>;
  return (
    <>
      {date ?? <Missing>Date inconnue</Missing>}
      {place && (
        <>
          {" à "}
          <Link href={`/places/${place.id}`}>{place.label}</Link>
        </>
      )}
    </>
  );
}

function Missing({ children }: { children: string }) {
  return <span className={styles.missing}>{children}</span>;
}
