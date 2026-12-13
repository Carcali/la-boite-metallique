import type { ComponentProps } from "react";

import { Input } from "./input";
import styles from "./field.module.scss";

type FieldProps = ComponentProps<"input"> & {
  name: string;
  label: string;
  /** Help text under the field ("Ex. 45,764"). */
  hint?: string;
  /** Error messages from validation; the first one is shown. */
  errors?: string[];
};

// A labelled text input with its hint and error message, linked for screen readers.
export function Field({
  label,
  hint,
  errors,
  id,
  name,
  ...inputProps
}: FieldProps) {
  const inputId = id ?? name;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const error = errors?.[0];
  const describedBy =
    [hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={styles.field}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      <Input
        id={inputId}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...inputProps}
      />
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
