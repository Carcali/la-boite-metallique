"use client";

import { FuzzyDateField } from "@/components/fuzzy-date-field";
import { PersonChoiceFields } from "@/components/person-choice-fields";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import {
  RELATIVE_KIND_LABELS,
  type RelationshipFormState,
  type RelativeKind,
} from "@/lib/relationships/validation";
import { useActionForm } from "@/lib/use-action-form";

import styles from "./relationship-form.module.scss";

type RelationshipFormProps = {
  /** createRelationship bound to the person's id and the kind of relative. */
  action: (
    state: RelationshipFormState,
    formData: FormData,
  ) => Promise<RelationshipFormState>;
  kind: RelativeKind;
  /** Labels of the other people, suggested in the person field. */
  personLabels: string[];
  submitLabel: string;
  cancelHref: string;
};

const initialState: RelationshipFormState = {};

// Adds a parent, a child or a union: the relative is chosen among the existing
// records, or created here with a first name and a name (to be completed on
// their own page).
export function RelationshipForm({
  action,
  kind,
  personLabels,
  submitLabel,
  cancelHref,
}: RelationshipFormProps) {
  const { state, formAction, isPending, onSubmit } = useActionForm(
    action,
    initialState,
  );
  const values = state.values;
  const errors = state.errors;

  return (
    <form
      action={formAction}
      onSubmit={onSubmit}
      className={styles.form}
      noValidate
    >
      {state.formError && (
        <p role="alert" className={styles.formError}>
          {state.formError}
        </p>
      )}

      <PersonChoiceFields
        legend={RELATIVE_KIND_LABELS[kind].relative}
        name="relative"
        personLabels={personLabels}
        values={values}
        errors={errors}
        newRecordHelp="La fiche est créée avec le lien ; complétez-la ensuite sur sa page."
      />

      {kind === "union" && (
        <FuzzyDateField
          name="date"
          legend="Date de l’union (mariage…)"
          defaultValue={values?.date}
          errors={errors?.date}
        />
      )}

      <div className={styles.actions}>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Enregistrement…" : submitLabel}
        </Button>
        <ButtonLink href={cancelHref} variant="secondary">
          Annuler
        </ButtonLink>
      </div>
    </form>
  );
}
