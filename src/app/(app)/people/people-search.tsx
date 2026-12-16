"use client";

import { Search } from "lucide-react";
import { debounce, useQueryStates } from "nuqs";
import { useTransition } from "react";

import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { peopleSearchParams } from "@/lib/people/search-params";

import styles from "./people-search.module.scss";

// Search box and status filter of the people list, kept in the URL
// (?q=…&status=…). Same mechanism as the places search.
export function PeopleSearch() {
  const [isPending, startTransition] = useTransition();
  const [{ q, status }, setSearchParams] = useQueryStates(peopleSearchParams, {
    shallow: false,
    startTransition,
  });

  return (
    <div className={styles.bar} role="search">
      <div className={styles.search}>
        <label htmlFor="people-search" className={styles.hiddenLabel}>
          Rechercher une personne
        </label>
        <Search aria-hidden size={16} className={styles.icon} />
        <Input
          id="people-search"
          type="search"
          placeholder="Prénom, nom ou surnom"
          autoComplete="off"
          value={q}
          onChange={(event) => {
            const value = event.target.value;
            void setSearchParams(
              { q: value || null, page: null },
              { limitUrlUpdates: value ? debounce(300) : undefined },
            );
          }}
          className={styles.input}
        />
      </div>

      <div className={styles.filter}>
        <label htmlFor="people-status" className={styles.label}>
          Fiches
        </label>
        <Select
          id="people-status"
          value={status ?? ""}
          onChange={(event) => {
            const value = event.target.value;
            void setSearchParams({
              status:
                value === "incomplete" || value === "complete" ? value : null,
              page: null,
            });
          }}
        >
          <option value="">Toutes</option>
          <option value="incomplete">À compléter</option>
          <option value="complete">Complètes</option>
        </Select>
      </div>

      {isPending && (
        <span className={styles.pending} role="status">
          Recherche…
        </span>
      )}
    </div>
  );
}
