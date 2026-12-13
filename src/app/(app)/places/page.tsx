import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button-link";
import { Pagination } from "@/components/ui/pagination";
import { Table } from "@/components/ui/table";
import { requireUser } from "@/lib/guards";
import { listPlaces } from "@/lib/places/queries";
import {
  loadPlacesSearchParams,
  serializePlacesSearchParams,
} from "@/lib/places/search-params";
import { canEdit } from "@/lib/roles";

import { PlacesSearch } from "./places-search";
import styles from "./places.module.scss";

export const metadata: Metadata = {
  title: "Lieux",
};

// Browse: the page (server) checks the session, reads the URL, queries the
// database and renders. Only the search box is a client component.
export default async function PlacesPage({
  searchParams,
}: PageProps<"/places">) {
  const user = await requireUser();
  const { q, page } = await loadPlacesSearchParams(searchParams);
  const result = await listPlaces({ q, page });
  const addButton = canEdit(user.role) && (
    <ButtonLink href="/places/new">
      <Plus aria-hidden size={16} />
      Ajouter un lieu
    </ButtonLink>
  );

  return (
    <>
      <PageHeader
        title="Lieux"
        description="Les lieux des photos, des naissances et des décès."
        actions={addButton}
      />

      <div className={styles.list}>
        <PlacesSearch />

        {result.total === 0 ? (
          q ? (
            <EmptyState
              title={`Aucun lieu ne correspond à « ${q} ».`}
              description="Vérifiez l’orthographe, ou cherchez par ville ou par pays."
            />
          ) : (
            <EmptyState
              title="Aucun lieu pour l’instant."
              description="Les lieux servent à situer les photos, les naissances et les décès."
              action={addButton}
            />
          )
        ) : (
          <>
            <p className={styles.count} aria-live="polite">
              {result.total} lieu{result.total > 1 ? "x" : ""}
            </p>
            <Table>
              <thead>
                <tr>
                  <th scope="col">Nom</th>
                  <th scope="col">Ville</th>
                  <th scope="col">Pays</th>
                </tr>
              </thead>
              <tbody>
                {result.places.map((place) => (
                  <tr key={place.id}>
                    <td>
                      <Link href={`/places/${place.id}`}>{place.name}</Link>
                    </td>
                    <td>{place.city}</td>
                    <td>{place.country}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination
              page={result.page}
              pageCount={result.pageCount}
              hrefForPage={(target) =>
                serializePlacesSearchParams("/places", {
                  q: q || null,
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
