import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import styles from "./pagination.module.scss";

type PaginationProps = {
  page: number;
  pageCount: number;
  /** URL of a page, keeping the other search params (see search-params.ts). */
  hrefForPage: (page: number) => string;
};

// Previous / next links. Plain links: they work without JavaScript and
// each page has its own URL.
export function Pagination({ page, pageCount, hrefForPage }: PaginationProps) {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label="Pagination" className={styles.pagination}>
      {page > 1 ? (
        <Link href={hrefForPage(page - 1)} className={styles.link}>
          <ChevronLeft aria-hidden size={16} />
          Précédente
        </Link>
      ) : (
        <span />
      )}
      <p className={styles.status}>
        Page {page} sur {pageCount}
      </p>
      {page < pageCount ? (
        <Link href={hrefForPage(page + 1)} className={styles.link}>
          Suivante
          <ChevronRight aria-hidden size={16} />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
