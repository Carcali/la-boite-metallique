import type { ComponentProps } from "react";

import { Input } from "./input";
import styles from "./field.module.scss";

type FieldProps = ComponentProps<"input"> & {
  name: string;
  label: string;
  /** Error messages from validation; the first one is shown. */
  errors?: string[];
};

// A labelled text input with its error message, linked for screen readers.
export function Field({ label, errors, id, name, ...inputProps }: FieldProps) {
  const inputId = id ?? name;
  const errorId = `${inputId}-error`;
  const error = errors?.[0];

  return (
    <div className={styles.field}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      <Input
        id={inputId}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...inputProps}
      />
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
