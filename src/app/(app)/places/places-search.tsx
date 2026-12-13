"use client";

import { Search } from "lucide-react";
import { debounce, useQueryStates } from "nuqs";
import { useTransition } from "react";

import { Input } from "@/components/ui/input";
import { placesSearchParams } from "@/lib/places/search-params";

import styles from "./places-search.module.scss";

// Search box of the places list. Typing updates ?q= in the URL (after a short
// pause), and the server page renders the new results.
export function PlacesSearch() {
  // isPending: true while the server renders the new results.
  const [isPending, startTransition] = useTransition();
  const [{ q }, setSearchParams] = useQueryStates(placesSearchParams, {
    // shallow: false asks the server for the new results.
    shallow: false,
    startTransition,
  });

  return (
    <div className={styles.search} role="search">
      <label htmlFor="places-search" className={styles.label}>
        Rechercher un lieu
      </label>
      <Search aria-hidden size={16} className={styles.icon} />
      <Input
        id="places-search"
        type="search"
        placeholder="Nom, ville ou pays"
        autoComplete="off"
        value={q}
        onChange={(event) => {
          const value = event.target.value;
          void setSearchParams(
            // Back to page 1 for a new search; an empty search leaves the URL.
            { q: value || null, page: null },
            // Waits for a pause in typing, but clears the search at once.
            { limitUrlUpdates: value ? debounce(300) : undefined },
          );
        }}
        className={styles.input}
      />
      {isPending && (
        <span className={styles.pending} role="status">
          Recherche…
        </span>
      )}
    </div>
  );
}
