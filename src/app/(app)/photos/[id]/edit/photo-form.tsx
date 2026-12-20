"use client";

import { FuzzyDateField } from "@/components/fuzzy-date-field";
import { PlaceInput } from "@/components/place-input";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Field } from "@/components/ui/field";
import { FormField } from "@/components/ui/form-field";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { PhotoFormState, PhotoFormValues } from "@/lib/photos/validation";
import { useActionForm } from "@/lib/use-action-form";

import styles from "./photo-form.module.scss";

type PhotoFormProps = {
  /** updatePhoto bound to the photo's id. */
  action: (
    state: PhotoFormState,
    formData: FormData,
  ) => Promise<PhotoFormState>;
  initialValues: PhotoFormValues;
  /** Labels of the known places, suggested in the place field. */
  placeLabels: string[];
  /** The chapters, in book order ("3. Les vacances"). */
  chapterOptions: { id: number; label: string }[];
  cancelHref: string;
};

const initialState: PhotoFormState = {};

// What is known about a photo. Its people are added from its page, and the
// story (rich text) will come with the editor (roadmap, step 10).
export function PhotoForm({
  action,
  initialValues,
  placeLabels,
  chapterOptions,
  cancelHref,
}: PhotoFormProps) {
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

      <Field
        label="Titre"
        name="title"
        autoComplete="off"
        hint="Ex. « Mariage de Jeanne et Pierre ». À défaut, le nom du fichier est affiché."
        defaultValue={values.title}
        errors={errors?.title}
      />
      <FuzzyDateField
        name="date"
        legend="Date"
        defaultValue={values.date}
        errors={errors?.date}
      />
      <PlaceInput
        name="place"
        label="Lieu"
        placeLabels={placeLabels}
        defaultValue={values.place}
        errors={errors?.place}
      />
      <FormField
        label="Chapitre"
        hint="La partie du livre où placer la photo."
        errors={errors?.chapter}
      >
        {(control) => (
          <Select {...control} name="chapter" defaultValue={values.chapter}>
            <option value="">Sans chapitre</option>
            {chapterOptions.map((chapter) => (
              <option key={chapter.id} value={chapter.id}>
                {chapter.label}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <FormField
        label="Légende"
        hint="Une ou deux phrases, reprises sous la photo dans le livre."
        errors={errors?.caption}
      >
        {(control) => (
          <Textarea
            {...control}
            name="caption"
            rows={3}
            defaultValue={values.caption}
          />
        )}
      </FormField>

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
