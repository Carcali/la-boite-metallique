import { Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { useId, type ReactNode } from "react";

import { ButtonLink } from "@/components/ui/button-link";
import { formatFuzzyDate } from "@/lib/dates";
import { formatLifespan, formatPersonName } from "@/lib/people/format";
import { deleteRelationship } from "@/lib/relationships/actions";
import type { Family, Relative } from "@/lib/relationships/family";
import { MAX_PARENTS } from "@/lib/relationships/rules";
import {
  RELATIVE_KIND_LABELS,
  type RelativeKind,
} from "@/lib/relationships/validation";

import styles from "./family-section.module.scss";
import { RemoveLinkButton } from "./remove-link-button";

type FamilySectionProps = {
  personId: number;
  personName: string;
  family: Family;
  canEdit: boolean;
};

// Parents, unions, children (stored links) and siblings (deduced) of a person.
// Editors add, edit and remove links from here.
export function FamilySection({
  personId,
  personName,
  family,
  canEdit,
}: FamilySectionProps) {
  // Unique: the page of another person may be kept in the document too.
  const titleId = useId();
  const addHref = (kind: RelativeKind) =>
    `/people/${personId}/relationships/new?type=${kind}`;
  const removeButton = (relationshipId: number, relative: Relative) =>
    canEdit && (
      <RemoveLinkButton
        // Both ids are fixed on the server (CLAUDE.md, rule 6).
        action={deleteRelationship.bind(null, personId, relationshipId)}
        personName={personName}
        relativeName={formatPersonName(relative)}
      />
    );
  const parentName = (parentId: number) => {
    const parent = family.parents.find(({ person }) => person.id === parentId);
    return parent ? formatPersonName(parent.person) : null;
  };

  return (
    <section aria-labelledby={titleId} className={styles.family}>
      <h2 id={titleId} className={styles.title}>
        Famille
      </h2>
      <div className={styles.groups}>
        <FamilyGroup
          title="Parents"
          empty="Aucun parent renseigné."
          addLink={
            canEdit && family.parents.length < MAX_PARENTS
              ? {
                  href: addHref("parent"),
                  label: RELATIVE_KIND_LABELS.parent.add,
                }
              : null
          }
        >
          {family.parents.map(({ relationshipId, person }) => (
            <RelativeItem
              key={relationshipId}
              person={person}
              actions={removeButton(relationshipId, person)}
            />
          ))}
        </FamilyGroup>

        <FamilyGroup
          title="Unions"
          empty="Aucune union renseignée."
          addLink={
            canEdit
              ? {
                  href: addHref("union"),
                  label: RELATIVE_KIND_LABELS.union.add,
                }
              : null
          }
        >
          {family.unions.map(({ relationshipId, person, date }) => {
            const unionDate = formatFuzzyDate(date);
            return (
              <RelativeItem
                key={relationshipId}
                person={person}
                detail={
                  unionDate ? `Union : ${unionDate}` : "Date d’union inconnue"
                }
                actions={
                  canEdit && (
                    <>
                      <ButtonLink
                        href={`/people/${personId}/relationships/${relationshipId}/edit`}
                        variant="ghost"
                        size="sm"
                        aria-label={`Modifier l’union avec ${formatPersonName(person)}`}
                      >
                        <Pencil aria-hidden size={14} />
                        Modifier
                      </ButtonLink>
                      {removeButton(relationshipId, person)}
                    </>
                  )
                }
              />
            );
          })}
        </FamilyGroup>

        <FamilyGroup
          title="Enfants"
          empty="Aucun enfant renseigné."
          addLink={
            canEdit
              ? {
                  href: addHref("child"),
                  label: RELATIVE_KIND_LABELS.child.add,
                }
              : null
          }
        >
          {family.children.map(({ relationshipId, person }) => (
            <RelativeItem
              key={relationshipId}
              person={person}
              actions={removeButton(relationshipId, person)}
            />
          ))}
        </FamilyGroup>

        <FamilyGroup
          title="Frères et sœurs"
          empty={
            family.parents.length === 0
              ? "Renseignez les parents pour les voir apparaître ici."
              : "Aucun, d’après les parents renseignés."
          }
          note={
            family.siblings.length > 0
              ? "Déduits des parents communs."
              : undefined
          }
        >
          {family.siblings.map(({ person, sharedParentIds }) => {
            // One shared parent: maybe a half-sibling, maybe the other parent
            // is missing. Say which parent is shared rather than guess.
            const sharedName =
              sharedParentIds.length === 1
                ? parentName(sharedParentIds[0])
                : null;
            return (
              <RelativeItem
                key={person.id}
                person={person}
                detail={
                  sharedName ? `Parent commun : ${sharedName}` : undefined
                }
              />
            );
          })}
        </FamilyGroup>
      </div>
    </section>
  );
}

function FamilyGroup({
  title,
  empty,
  note,
  addLink,
  children,
}: {
  title: string;
  empty: string;
  note?: string;
  addLink?: { href: string; label: string } | null;
  children: ReactNode[];
}) {
  return (
    <div className={styles.group}>
      <h3 className={styles.groupTitle}>{title}</h3>
      {children.length > 0 ? (
        <ul className={styles.list}>{children}</ul>
      ) : (
        <p className={styles.empty}>{empty}</p>
      )}
      {note && <p className={styles.note}>{note}</p>}
      {addLink && (
        <ButtonLink
          href={addLink.href}
          variant="secondary"
          size="sm"
          className={styles.add}
        >
          <Plus aria-hidden size={14} />
          {addLink.label}
        </ButtonLink>
      )}
    </div>
  );
}

function RelativeItem({
  person,
  detail,
  actions,
}: {
  person: Relative;
  detail?: string;
  actions?: ReactNode;
}) {
  const lifespan = formatLifespan(person);
  return (
    <li className={styles.item}>
      <div className={styles.identity}>
        <Link href={`/people/${person.id}`} className={styles.name}>
          {formatPersonName(person)}
        </Link>
        {lifespan && <span className={styles.secondary}>{lifespan}</span>}
        {detail && <span className={styles.secondary}>{detail}</span>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </li>
  );
}
