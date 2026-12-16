import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button-link";
import { Pagination } from "@/components/ui/pagination";
import { Table } from "@/components/ui/table";
import { formatFuzzyDate } from "@/lib/dates";
import { requireUser } from "@/lib/guards";
import {
  formatBirthName,
  formatNickname,
  formatPersonName,
} from "@/lib/people/format";
import { listPeople } from "@/lib/people/queries";
import {
  loadPeopleSearchParams,
  serializePeopleSearchParams,
} from "@/lib/people/search-params";
import { canEdit } from "@/lib/roles";

import { PeopleSearch } from "./people-search";
import styles from "./people.module.scss";

export const metadata: Metadata = {
  title: "Personnes",
};

/** "12 juin 1958 · Lyon", either part alone, or null. */
function formatEvent(date: string | null, place: string | null) {
  return [date, place].filter(Boolean).join(" · ") || null;
}

// Browse.
export default async function PeoplePage({
  searchParams,
}: PageProps<"/people">) {
  const user = await requireUser();
  const { q, status, page } = await loadPeopleSearchParams(searchParams);
  const result = await listPeople({ q, status, page });
  const isFiltered = q !== "" || status !== null;
  const addButton = canEdit(user.role) && (
    <ButtonLink href="/people/new">
      <Plus aria-hidden size={16} />
      Ajouter une personne
    </ButtonLink>
  );

  return (
    <>
      <PageHeader
        title="Personnes"
        description="Les fiches des personnes qui apparaissent sur les photos."
        actions={addButton}
      />

      <div className={styles.list}>
        <PeopleSearch />

        {result.total === 0 ? (
          isFiltered ? (
            <EmptyState
              title="Aucune fiche ne correspond à cette recherche."
              description="Vérifiez l’orthographe, cherchez par surnom ou par nom de naissance, ou affichez toutes les fiches."
            />
          ) : (
            <EmptyState
              title="Aucune personne pour l’instant."
              description="Une fiche par personne : son identité, ses dates, et bientôt ses photos et sa famille."
              action={addButton}
            />
          )
        ) : (
          <>
            <p className={styles.count} aria-live="polite">
              {result.total} fiche{result.total > 1 ? "s" : ""}
            </p>
            <Table>
              <thead>
                <tr>
                  <th scope="col">Nom</th>
                  <th scope="col">Surnom</th>
                  <th scope="col">Naissance</th>
                  <th scope="col">Décès</th>
                  <th scope="col">Complétion</th>
                </tr>
              </thead>
              <tbody>
                {result.people.map((person) => {
                  const birthName = formatBirthName(person);
                  return (
                    <tr key={person.id}>
                      <td>
                        <Link href={`/people/${person.id}`}>
                          {formatPersonName(person)}
                        </Link>
                        {birthName && (
                          <span className={styles.secondary}> {birthName}</span>
                        )}
                      </td>
                      <td>{formatNickname(person.nickname)}</td>
                      <td>
                        {formatEvent(
                          formatFuzzyDate({
                            start: person.birthDateStart,
                            precision: person.birthDatePrecision,
                          }),
                          person.birthPlaceName,
                        )}
                      </td>
                      <td>
                        {formatEvent(
                          formatFuzzyDate({
                            start: person.deathDateStart,
                            precision: person.deathDatePrecision,
                          }),
                          person.deathPlaceName,
                        )}
                      </td>
                      <td className={styles.score}>
                        {person.completionScore} %
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
            <Pagination
              page={result.page}
              pageCount={result.pageCount}
              hrefForPage={(target) =>
                serializePeopleSearchParams("/people", {
                  q: q || null,
                  status,
                  page: target,
                })
              }
            />
          </>
        )}
      </div>
    </>
  );
}
