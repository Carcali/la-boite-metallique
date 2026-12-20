"use client";

import { Plus, X } from "lucide-react";
import { useQueryStates } from "nuqs";
import { useId, useState, useTransition, type FormEvent } from "react";

import { SuggestionInput } from "@/components/suggestion-input";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { findOption, type LabelOption } from "@/lib/labels";
import {
  GALLERY_SORT_LABELS,
  GALLERY_SORTS,
  gallerySearchParams,
  isGalleryFiltered,
  MAX_FILTER_PEOPLE,
  NONE,
  normalizePersonFilter,
  parseDecade,
} from "@/lib/photos/search-params";
import { parseId } from "@/lib/validation";

import styles from "./gallery-filters.module.scss";

type GalleryFiltersProps = {
  people: LabelOption[];
  places: LabelOption[];
  decades: number[];
  chapters: LabelOption[];
};

// The gallery's filters and sort, kept in the URL (see search-params.ts):
// changing one reloads the photos from the server and goes back to page 1.
export function GalleryFilters({
  people,
  places,
  decades,
  chapters,
}: GalleryFiltersProps) {
  const [isPending, startTransition] = useTransition();
  const [filters, setFilters] = useQueryStates(gallerySearchParams, {
    shallow: false,
    startTransition,
  });
  const [personError, setPersonError] = useState<string | null>(null);
  // Changed to empty the person field once a person is added.
  const [personFieldKey, setPersonFieldKey] = useState(0);
  const ids = {
    place: useId(),
    decade: useId(),
    chapter: useId(),
    sort: useId(),
    incomplete: useId(),
  };

  const chosenPeople = normalizePersonFilter(filters.person);
  const canAddPerson = chosenPeople.length < MAX_FILTER_PEOPLE;
  const personLabel = (id: number) =>
    people.find((option) => option.id === id)?.label ?? `Fiche n° ${id}`;
  const otherPeople = people.filter(
    (option) => !chosenPeople.includes(option.id),
  );

  function addPerson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = new FormData(event.currentTarget).get("person");
    const option =
      typeof typed === "string" ? findOption(otherPeople, typed) : null;
    if (!option) {
      setPersonError("Choisissez une personne parmi les fiches proposées.");
      return;
    }
    setPersonError(null);
    setPersonFieldKey((key) => key + 1);
    void setFilters({ person: [...chosenPeople, option.id], page: null });
  }

  function removePerson(id: number) {
    const rest = chosenPeople.filter((personId) => personId !== id);
    void setFilters({ person: rest.length > 0 ? rest : null, page: null });
  }

  return (
    <section className={styles.filters} aria-label="Filtres">
      <div className={styles.people}>
        <form
          className={styles.personForm}
          onSubmit={addPerson}
          role="search"
          aria-label="Filtrer par personne"
          noValidate
        >
          <SuggestionInput
            key={personFieldKey}
            name="person"
            label="Personne"
            suggestions={otherPeople.map((option) => option.label)}
            hint={
              canAddPerson
                ? "Tapez un prénom ou un nom, puis choisissez une fiche proposée."
                : `${MAX_FILTER_PEOPLE} personnes au plus.`
            }
            unknownHint="Personne sur les photos ne correspond à « {typed} »."
            errors={personError ? [personError] : undefined}
          />
          <Button
            type="submit"
            variant="secondary"
            disabled={!canAddPerson}
            className={styles.addButton}
          >
            <Plus aria-hidden size={16} />
            Ajouter
          </Button>
        </form>

        {chosenPeople.length > 0 && (
          <div className={styles.chosen}>
            <p className={styles.chosenLabel}>
              {chosenPeople.length > 1
                ? "Photos où ces personnes sont ensemble :"
                : "Photos de :"}
            </p>
            <ul className={styles.chips} aria-label="Personnes choisies">
              {chosenPeople.map((id) => (
                <li key={id} className={styles.chip}>
                  {personLabel(id)}
                  <button
                    type="button"
                    className={styles.chipButton}
                    aria-label={`Retirer ${personLabel(id)} du filtre`}
                    onClick={() => removePerson(id)}
                  >
                    <X aria-hidden size={14} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor={ids.place} className={styles.label}>
            Lieu
          </label>
          <Select
            id={ids.place}
            value={filters.place ?? ""}
            onChange={(event) =>
              void setFilters({
                place: parseId(event.target.value),
                page: null,
              })
            }
          >
            <option value="">Tous les lieux</option>
            {places.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        <div className={styles.field}>
          <label htmlFor={ids.decade} className={styles.label}>
            Décennie
          </label>
          <Select
            id={ids.decade}
            value={filters.decade ?? ""}
            onChange={(event) =>
              void setFilters({
                decade: parseDecade(event.target.value),
                page: null,
              })
            }
          >
            <option value="">Toutes</option>
            {decades.map((decade) => (
              <option key={decade} value={decade}>
                Années {decade}
              </option>
            ))}
            <option value={NONE}>Sans date</option>
          </Select>
        </div>

        <div className={styles.field}>
          <label htmlFor={ids.chapter} className={styles.label}>
            Chapitre
          </label>
          <Select
            id={ids.chapter}
            value={filters.chapter ?? ""}
            onChange={(event) => {
              const value = event.target.value;
              void setFilters({
                chapter: value === NONE ? NONE : parseId(value),
                page: null,
              });
            }}
          >
            <option value="">Tous</option>
            {chapters.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
            <option value={NONE}>Sans chapitre</option>
          </Select>
        </div>

        <div className={styles.field}>
          <label htmlFor={ids.sort} className={styles.label}>
            Tri
          </label>
          <Select
            id={ids.sort}
            value={filters.sort}
            onChange={(event) => {
              const sort = GALLERY_SORTS.find(
                (value) => value === event.target.value,
              );
              // The default sort stays out of the URL.
              void setFilters({
                sort: sort === "date" ? null : (sort ?? null),
                page: null,
              });
            }}
          >
            {GALLERY_SORTS.map((sort) => (
              <option key={sort} value={sort}>
                {GALLERY_SORT_LABELS[sort]}
              </option>
            ))}
          </Select>
        </div>

        <div className={styles.checkbox}>
          <input
            id={ids.incomplete}
            type="checkbox"
            checked={filters.incomplete}
            onChange={(event) =>
              void setFilters({
                incomplete: event.target.checked || null,
                page: null,
              })
            }
          />
          <label htmlFor={ids.incomplete}>À compléter</label>
        </div>

        {isGalleryFiltered(filters) && (
          <Button
            variant="ghost"
            onClick={() =>
              void setFilters({
                person: null,
                place: null,
                decade: null,
                chapter: null,
                incomplete: null,
                page: null,
              })
            }
          >
            <X aria-hidden size={16} />
            Effacer les filtres
          </Button>
        )}

        {isPending && (
          <span className={styles.pending} role="status">
            Chargement…
          </span>
        )}
      </div>
    </section>
  );
}
