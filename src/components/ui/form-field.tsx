import type { ReactNode } from "react";

import styles from "./field.module.scss";

/** Accessibility props to spread on the field's control (input, select…). */
export type FieldControlProps = {
  id: string;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
};

type FormFieldProps = {
  id: string;
  label: string;
  /** Help text under the control. */
  hint?: ReactNode;
  /** Error messages from validation; the first one is shown. */
  errors?: string[];
  children: (control: FieldControlProps) => ReactNode;
};

// Label, control, hint and error message, linked for screen readers. The
// control is given by the caller:
// <FormField id="notes" label="Notes">{(control) => <Textarea {...control} />}</FormField>
export function FormField({
  id,
  label,
  hint,
  errors,
  children,
}: FormFieldProps) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const error = errors?.[0];
  const describedBy =
    [hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {children({
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
      })}
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
