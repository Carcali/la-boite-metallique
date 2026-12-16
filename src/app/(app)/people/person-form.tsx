"use client";

import { FuzzyDateField } from "@/components/fuzzy-date-field";
import { PlaceInput } from "@/components/place-input";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Field } from "@/components/ui/field";
import { FormField } from "@/components/ui/form-field";
import { RadioGroup } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import {
  SEX_LABELS,
  SEXES,
  type PersonFormState,
  type PersonFormValues,
} from "@/lib/people/validation";
import { useActionForm } from "@/lib/use-action-form";

import styles from "./person-form.module.scss";

type PersonFormProps = {
  /** createPerson, or updatePerson bound to the person's id. */
  action: (
    state: PersonFormState,
    formData: FormData,
  ) => Promise<PersonFormState>;
  /** Current values when editing. */
  initialValues?: PersonFormValues;
  /** Labels of the known places, suggested in the place fields. */
  placeLabels: string[];
  submitLabel: string;
  cancelHref: string;
};

const initialState: PersonFormState = {};

const SEX_OPTIONS = SEXES.map((value) => ({
  value,
  label: SEX_LABELS[value],
}));

// Shared by the Add and Edit pages, like the place form: validation happens in
// the action, and the errors and typed values come back in `state`.
export function PersonForm({
  action,
  initialValues,
  placeLabels,
  submitLabel,
  cancelHref,
}: PersonFormProps) {
  const { state, formAction, isPending, onSubmit } = useActionForm(
    action,
    initialState,
  );
  const values = state.values ?? initialValues;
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

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Identité</legend>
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
            hint="Le nom d’usage (nom d’épouse, par exemple)"
            defaultValue={values?.lastName}
            errors={errors?.lastName}
          />
        </div>
        <div className={styles.row}>
          <Field
            label="Nom de naissance"
            name="birthName"
            autoComplete="off"
            hint="S’il diffère du nom d’usage"
            defaultValue={values?.birthName}
            errors={errors?.birthName}
          />
          <Field
            label="Surnom"
            name="nickname"
            autoComplete="off"
            hint="Ex. « Tata Jeanne », « Pépé »"
            defaultValue={values?.nickname}
            errors={errors?.nickname}
          />
        </div>
        <Field
          label="Métier"
          name="job"
          autoComplete="off"
          hint="Ex. « institutrice », « mineur puis cafetier »"
          defaultValue={values?.job}
          errors={errors?.job}
        />
        <RadioGroup
          name="sex"
          legend="Sexe"
          options={SEX_OPTIONS}
          defaultValue={values?.sex || "unknown"}
          errors={errors?.sex}
        />
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Naissance</legend>
        <FuzzyDateField
          name="birthDate"
          legend="Date"
          defaultValue={values?.birthDate}
          errors={errors?.birthDate}
        />
        <PlaceInput
          name="birthPlace"
          label="Lieu"
          placeLabels={placeLabels}
          defaultValue={values?.birthPlace}
          errors={errors?.birthPlace}
        />
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Décès</legend>
        <p className={styles.help}>
          À laisser vide si la personne est en vie ou si la date est inconnue.
        </p>
        <FuzzyDateField
          name="deathDate"
          legend="Date"
          defaultValue={values?.deathDate}
          errors={errors?.deathDate}
        />
        <PlaceInput
          name="deathPlace"
          label="Lieu"
          placeLabels={placeLabels}
          defaultValue={values?.deathPlace}
          errors={errors?.deathPlace}
        />
      </fieldset>

      <FormField
        id="notes"
        label="Notes"
        hint="Notes internes : sources, doutes, choses à vérifier."
        errors={errors?.notes}
      >
        {(control) => (
          <Textarea
            {...control}
            name="notes"
            rows={5}
            defaultValue={values?.notes}
          />
        )}
      </FormField>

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
