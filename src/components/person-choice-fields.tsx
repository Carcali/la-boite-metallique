"use client";

import { useState } from "react";

import { SuggestionInput } from "@/components/suggestion-input";
import { Field } from "@/components/ui/field";
import { RadioGroup } from "@/components/ui/radio-group";
import { SEX_LABELS, SEXES } from "@/lib/people/validation";

import styles from "./person-choice-fields.module.scss";

type ChoiceField = "mode" | "firstName" | "lastName" | "sex";

type PersonChoiceFieldsProps = {
  /** "Parent", "Personne sur la photo". */
  legend: string;
  /** Name of the field holding an existing person's label ("relative"…). */
  name: string;
  /** Labels of the people that can be chosen, suggested while typing. */
  personLabels: string[];
  /** Values typed before a validation error. */
  values?: Partial<Record<ChoiceField, string>> & Record<string, unknown>;
  errors?: Partial<Record<string, string[]>>;
  /** Explains that the new record is created with the rest of the form. */
  newRecordHelp: string;
};

const MODE_OPTIONS = [
  { value: "existing", label: "Une fiche existante" },
  { value: "new", label: "Une nouvelle fiche" },
];

const SEX_OPTIONS = SEXES.map((value) => ({
  value,
  label: SEX_LABELS[value],
}));

// A person chosen in a form (a relative, someone on a photo): among the
// existing records, or created here with a first name, a name and a sex, to
// be completed on their own page. Read on the server by resolvePersonChoice().
export function PersonChoiceFields({
  legend,
  name,
  personLabels,
  values,
  errors,
  newRecordHelp,
}: PersonChoiceFieldsProps) {
  // Shows the fields of the chosen mode. Nobody to choose from: a new record.
  const [mode, setMode] = useState(
    values?.mode || (personLabels.length > 0 ? "existing" : "new"),
  );
  const typedLabel = values?.[name];

  return (
    <>
      <RadioGroup
        name="mode"
        legend={legend}
        options={MODE_OPTIONS}
        defaultValue={mode}
        onValueChange={setMode}
        errors={errors?.mode}
      />

      {mode === "existing" ? (
        <SuggestionInput
          name={name}
          label="Personne"
          suggestions={personLabels}
          hint="Tapez un prénom ou un nom, puis choisissez une fiche proposée."
          unknownHint="Aucune fiche ne correspond à « {typed} » : choisissez une fiche proposée, ou « Une nouvelle fiche »."
          defaultValue={typeof typedLabel === "string" ? typedLabel : undefined}
          errors={errors?.[name]}
        />
      ) : (
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Nouvelle fiche</legend>
          <p className={styles.help}>{newRecordHelp}</p>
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
    </>
  );
}
