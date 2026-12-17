"use client";

import { FuzzyDateField } from "@/components/fuzzy-date-field";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import type { FuzzyDateFormValues } from "@/lib/dates";
import type { UnionDateFormState } from "@/lib/relationships/validation";
import { useActionForm } from "@/lib/use-action-form";

import styles from "../../relationship-form.module.scss";

type UnionDateFormProps = {
  /** updateUnionDate bound to the person's id and the union's id. */
  action: (
    state: UnionDateFormState,
    formData: FormData,
  ) => Promise<UnionDateFormState>;
  initialDate: FuzzyDateFormValues;
  cancelHref: string;
};

const initialState: UnionDateFormState = {};

// Editing a union: only its date. To link someone else, remove the union and
// add a new one.
export function UnionDateForm({
  action,
  initialDate,
  cancelHref,
}: UnionDateFormProps) {
  const { state, formAction, isPending, onSubmit } = useActionForm(
    action,
    initialState,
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
      <FuzzyDateField
        name="date"
        legend="Date de l’union (mariage…)"
        defaultValue={state.values?.date ?? initialDate}
        errors={state.errors?.date}
      />
      <div className={styles.actions}>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Enregistrement…" : "Enregistrer"}
        </Button>
        <ButtonLink href={cancelHref} variant="secondary">
          Annuler
        </ButtonLink>
      </div>
    </form>
  );
}
