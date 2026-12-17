"use client";

import { useState } from "react";

import { FuzzyDateField } from "@/components/fuzzy-date-field";
import { SuggestionInput } from "@/components/suggestion-input";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Field } from "@/components/ui/field";
import { RadioGroup } from "@/components/ui/radio-group";
import { SEX_LABELS, SEXES } from "@/lib/people/validation";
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

const MODE_OPTIONS = [
  { value: "existing", label: "Une fiche existante" },
  { value: "new", label: "Une nouvelle fiche" },
];

const SEX_OPTIONS = SEXES.map((value) => ({
  value,
  label: SEX_LABELS[value],
}));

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
  // Shows the fields of the chosen mode. Nobody to choose from: a new record.
  const [mode, setMode] = useState(
    values?.mode || (personLabels.length > 0 ? "existing" : "new"),
  );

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

      <RadioGroup
        name="mode"
        legend={RELATIVE_KIND_LABELS[kind].relative}
        options={MODE_OPTIONS}
        defaultValue={mode}
        onValueChange={setMode}
        errors={errors?.mode}
      />

      {mode === "existing" ? (
        <SuggestionInput
          name="relative"
          label="Personne"
          suggestions={personLabels}
          hint="Tapez un prénom ou un nom, puis choisissez une fiche proposée."
          unknownHint="Aucune fiche ne correspond à « {typed} » : choisissez une fiche proposée, ou « Une nouvelle fiche »."
          defaultValue={values?.relative}
          errors={errors?.relative}
        />
      ) : (
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Nouvelle fiche</legend>
          <p className={styles.help}>
            La fiche est créée avec le lien ; complétez-la ensuite sur sa page.
          </p>
          <div className={styles.row}>
            <Field
              label="Prénom"
              name="firstName"
              required
              autoComplete="off"
              defaultValue={values?.firstName}
              errors={errors?.firstName}
            />
            <Field
              label="Nom"
              name="lastName"
              autoComplete="off"
              defaultValue={values?.lastName}
              errors={errors?.lastName}
            />
          </div>
          <RadioGroup
            name="sex"
            legend="Sexe"
            options={SEX_OPTIONS}
            defaultValue={values?.sex || "unknown"}
            errors={errors?.sex}
          />
        </fieldset>
      )}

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
