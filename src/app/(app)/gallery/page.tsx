import { Upload } from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button-link";
import { Pagination } from "@/components/ui/pagination";
import { requireUser } from "@/lib/guards";
import {
  getGalleryFilterOptions,
  listGalleryPhotos,
} from "@/lib/photos/queries";
import {
  isGalleryFiltered,
  loadGallerySearchParams,
  normalizePersonFilter,
  serializeGallerySearchParams,
} from "@/lib/photos/search-params";
import { canEdit } from "@/lib/roles";

import { GalleryFilters } from "./gallery-filters";
import styles from "./gallery.module.scss";
import { PhotoGrid } from "./photo-grid";

export const metadata: Metadata = {
  title: "Galerie",
};

/** "1 photo", "12 photos"; "trouvée(s)" when filtered. */
function formatCount(total: number, isFiltered: boolean): string {
  const plural = total > 1 ? "s" : "";
  return `${total} photo${plural}${isFiltered ? ` trouvée${plural}` : ""}`;
}

// Browse: the photos in justified rows, filtered and sorted from the URL,
// 48 per page; a click opens the viewer.
export default async function GalleryPage({
  searchParams,
}: PageProps<"/gallery">) {
  const user = await requireUser();
  const params = await loadGallerySearchParams(searchParams);
  const filters = { ...params, person: normalizePersonFilter(params.person) };
  const [result, options] = await Promise.all([
    listGalleryPhotos(filters),
    getGalleryFilterOptions(filters),
  ]);
  const isFiltered = isGalleryFiltered(filters);
  const importButton = canEdit(user.role) && (
    <ButtonLink href="/photos/import">
      <Upload aria-hidden size={16} />
      Importer des scans
    </ButtonLink>
  );

  if (result.total === 0 && !isFiltered) {
    return (
      <>
        <PageHeader title="Galerie" actions={importButton} />
        <EmptyState
          title="Aucune photo pour l’instant."
          description="Les scans importés apparaîtront ici."
          action={importButton}
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Galerie"
        description="Filtrez par personne, lieu, décennie ou chapitre ; cliquez sur une photo pour l’agrandir."
        actions={importButton}
      />

      <div className={styles.gallery}>
        <GalleryFilters
          people={options.people}
          places={options.places}
          decades={options.decades}
          chapters={options.chapters}
        />

        <p className={styles.count} aria-live="polite">
          {formatCount(result.total, isFiltered)}
        </p>

        {result.total === 0 ? (
          <EmptyState
            title="Aucune photo ne correspond à ces filtres."
            description="Retirez un filtre, ou effacez-les pour revoir toutes les photos."
          />
        ) : (
          <>
            <PhotoGrid photos={result.items} />
            <Pagination
              page={result.page}
              pageCount={result.pageCount}
              hrefForPage={(target) =>
                // Default values (no filter, date order, page 1) stay out of the URL.
                serializeGallerySearchParams("/gallery", {
                  ...filters,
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
