"use client";

import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Field } from "@/components/ui/field";
import type { PlaceFormState, PlaceFormValues } from "@/lib/places/validation";
import { useActionForm } from "@/lib/use-action-form";

import styles from "./place-form.module.scss";

type PlaceFormProps = {
  /** createPlace, or updatePlace bound to the place's id. */
  action: (
    state: PlaceFormState,
    formData: FormData,
  ) => Promise<PlaceFormState>;
  /** Current values when editing. */
  initialValues?: PlaceFormValues;
  submitLabel: string;
  cancelHref: string;
};

const initialState: PlaceFormState = {};

// Shared by the Add and Edit pages. Validation happens on the server, in the
// action; the errors and typed values come back in `state`.
export function PlaceForm({
  action,
  initialValues,
  submitLabel,
  cancelHref,
}: PlaceFormProps) {
  const { state, formAction, isPending, onSubmit } = useActionForm(
    action,
    initialState,
  );
  // Without JavaScript, the page is rendered again: show what was typed.
  const values = state.values ?? initialValues;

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

      <Field
        label="Nom"
        name="name"
        required
        hint="Ex. « Église Saint-Nizier », « Maison de Mamie »"
        defaultValue={values?.name}
        errors={state.errors?.name}
      />
      <div className={styles.row}>
        <Field
          label="Ville"
          name="city"
          autoComplete="off"
          defaultValue={values?.city}
          errors={state.errors?.city}
        />
        <Field
          label="Pays"
          name="country"
          autoComplete="off"
          defaultValue={values?.country}
          errors={state.errors?.country}
        />
      </div>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Coordonnées GPS (facultatif)</legend>
        <p className={styles.help}>
          Pour placer le lieu sur une carte : clic droit sur le lieu dans une
          carte en ligne, puis copiez les deux nombres.
        </p>
        <div className={styles.row}>
          <Field
            label="Latitude"
            name="latitude"
            inputMode="decimal"
            hint="Ex. 45,764"
            defaultValue={values?.latitude}
            errors={state.errors?.latitude}
          />
          <Field
            label="Longitude"
            name="longitude"
            inputMode="decimal"
            hint="Ex. 4,836"
            defaultValue={values?.longitude}
            errors={state.errors?.longitude}
          />
        </div>
      </fieldset>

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
