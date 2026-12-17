"use client";

import { IdCard, LocateFixed } from "lucide-react";
import { useState, type FormEvent } from "react";

import { SuggestionInput } from "@/components/suggestion-input";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { findOption } from "@/lib/labels";
import type { ChartPerson } from "@/lib/tree/chart-data";

import styles from "./family-tree.module.scss";

type TreeToolbarProps = {
  /** The person the tree is centred on. */
  person: ChartPerson;
  options: { id: number; label: string }[];
  onSelect: (personId: number) => void;
};

// Above the tree: who it is centred on, a link to their page, and a field to
// centre it on someone else.
export function TreeToolbar({ person, options, onSelect }: TreeToolbarProps) {
  const [error, setError] = useState<string | null>(null);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = new FormData(event.currentTarget).get("person");
    const option =
      typeof typed === "string" ? findOption(options, typed) : null;
    if (!option) {
      setError("Choisissez une personne parmi les fiches proposées.");
      return;
    }
    setError(null);
    onSelect(option.id);
  }

  return (
    <div className={styles.toolbar}>
      <div className={styles.current} aria-live="polite">
        <p className={styles.currentLabel}>Arbre centré sur</p>
        <p className={styles.currentName}>
          {person.data.name}
          {person.data.lifespan && (
            <span className={styles.currentDates}>
              {" "}
              ({person.data.lifespan})
            </span>
          )}
        </p>
        <ButtonLink href={`/people/${person.id}`} variant="secondary" size="sm">
          <IdCard aria-hidden size={14} />
          Voir la fiche
        </ButtonLink>
      </div>

      <form
        className={styles.search}
        onSubmit={onSubmit}
        role="search"
        noValidate
      >
        <SuggestionInput
          name="person"
          label="Centrer sur…"
          suggestions={options.map((option) => option.label)}
          hint="Tapez un prénom ou un nom, puis choisissez une fiche proposée."
          unknownHint="Aucune fiche de l’arbre ne correspond à « {typed} »."
          errors={error ? [error] : undefined}
        />
        <Button
          type="submit"
          variant="secondary"
          className={styles.searchButton}
        >
          <LocateFixed aria-hidden size={16} />
          Centrer
        </Button>
      </form>
    </div>
  );
}
