"use client";

import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Field } from "@/components/ui/field";
import { FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import type {
  ChapterFormState,
  ChapterFormValues,
} from "@/lib/chapters/validation";
import { useActionForm } from "@/lib/use-action-form";

import styles from "./chapter-form.module.scss";

type ChapterFormProps = {
  /** createChapter, or updateChapter bound to the chapter's id. */
  action: (
    state: ChapterFormState,
    formData: FormData,
  ) => Promise<ChapterFormState>;
  /** Current values when editing. */
  initialValues?: ChapterFormValues;
  submitLabel: string;
  cancelHref: string;
};

const initialState: ChapterFormState = {};

// Shared by the Add and Edit pages. Validation happens on the server, in the
// action; the errors and typed values come back in `state`.
export function ChapterForm({
  action,
  initialValues,
  submitLabel,
  cancelHref,
}: ChapterFormProps) {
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
        label="Titre"
        name="title"
        required
        autoComplete="off"
        hint="Ex. « L’enfance à Lyon », « Le mariage de Jeanne et Pierre »"
        defaultValue={values?.title}
        errors={state.errors?.title}
      />
      <FormField
        label="Description"
        hint="Ce que raconte le chapitre, les photos à y mettre (facultatif)."
        errors={state.errors?.description}
      >
        {(control) => (
          <Textarea
            {...control}
            name="description"
            rows={5}
            defaultValue={values?.description}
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
