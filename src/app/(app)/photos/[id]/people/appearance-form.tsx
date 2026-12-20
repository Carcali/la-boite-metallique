"use client";

import { PersonChoiceFields } from "@/components/person-choice-fields";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Field } from "@/components/ui/field";
import { RadioGroup } from "@/components/ui/radio-group";
import {
  CERTAINTIES,
  CERTAINTY_LABELS,
  type AppearanceDetailsFormState,
  type AppearanceDetailsFormValues,
  type AppearanceFormState,
} from "@/lib/appearances/validation";
import { useActionForm } from "@/lib/use-action-form";

import styles from "./appearance-form.module.scss";

const CERTAINTY_OPTIONS = CERTAINTIES.map((value) => ({
  value,
  label: CERTAINTY_LABELS[value],
}));

type AddAppearanceFormProps = {
  /** createAppearance bound to the photo's id. */
  action: (
    state: AppearanceFormState,
    formData: FormData,
  ) => Promise<AppearanceFormState>;
  /** Labels of the people not yet on the photo. */
  personLabels: string[];
  cancelHref: string;
};

const addInitialState: AppearanceFormState = {};

// Adds someone to a photo: an existing record, or a new one created here.
export function AddAppearanceForm({
  action,
  personLabels,
  cancelHref,
}: AddAppearanceFormProps) {
  const { state, formAction, isPending, onSubmit } = useActionForm(
    action,
    addInitialState,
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
      <PersonChoiceFields
        legend="Personne sur la photo"
        name="person"
        personLabels={personLabels}
        values={state.values}
        errors={state.errors}
        newRecordHelp="La fiche est créée avec l’identification ; complétez-la ensuite sur sa page."
      />
      <DetailsFields values={state.values} errors={state.errors} />
      <FormActions
        isPending={isPending}
        submitLabel="Ajouter à la photo"
        cancelHref={cancelHref}
      />
    </form>
  );
}

type EditAppearanceFormProps = {
  /** updateAppearance bound to the photo's and the person's ids. */
  action: (
    state: AppearanceDetailsFormState,
    formData: FormData,
  ) => Promise<AppearanceDetailsFormState>;
  initialValues: AppearanceDetailsFormValues;
  cancelHref: string;
};

const editInitialState: AppearanceDetailsFormState = {};

// Edits where someone stands on a photo and how sure we are.
export function EditAppearanceForm({
  action,
  initialValues,
  cancelHref,
}: EditAppearanceFormProps) {
  const { state, formAction, isPending, onSubmit } = useActionForm(
    action,
    editInitialState,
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
      <DetailsFields
        values={state.values ?? initialValues}
        errors={state.errors}
      />
      <FormActions
        isPending={isPending}
        submitLabel="Enregistrer"
        cancelHref={cancelHref}
      />
    </form>
  );
}

function DetailsFields({
  values,
  errors,
}: {
  values?: Partial<AppearanceDetailsFormValues>;
  errors?: Partial<Record<keyof AppearanceDetailsFormValues, string[]>>;
}) {
  return (
    <>
      <Field
        label="Position sur la photo"
        name="position"
        autoComplete="off"
        hint="Ex. « 2e à gauche, rang du haut », « au centre, en robe claire »"
        defaultValue={values?.position}
        errors={errors?.position}
      />
      <RadioGroup
        name="certainty"
        legend="Certitude"
        options={CERTAINTY_OPTIONS}
        defaultValue={values?.certainty || "certain"}
        errors={errors?.certainty}
      />
    </>
  );
}

function FormActions({
  isPending,
  submitLabel,
  cancelHref,
}: {
  isPending: boolean;
  submitLabel: string;
  cancelHref: string;
}) {
  return (
    <div className={styles.actions}>
      <Button type="submit" disabled={isPending}>
        {isPending ? "Enregistrement…" : submitLabel}
      </Button>
      <ButtonLink href={cancelHref} variant="secondary">
        Annuler
      </ButtonLink>
    </div>
  );
}
