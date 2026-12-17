import { useId } from "react";

import styles from "./radio-group.module.scss";

type RadioGroupProps = {
  name: string;
  legend: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
  /** Error messages from validation; the first one is shown. */
  errors?: string[];
  /** Called when another option is chosen (to show other fields…). */
  onValueChange?: (value: string) => void;
};

// Native radio buttons in a fieldset: the legend names the group for screen
// readers, and arrow keys move between the options.
export function RadioGroup({
  name,
  legend,
  options,
  defaultValue,
  errors,
  onValueChange,
}: RadioGroupProps) {
  // Unique even when another page with the same form is kept in the document.
  const errorId = useId();
  const error = errors?.[0];

  return (
    <fieldset
      className={styles.group}
      aria-describedby={error ? errorId : undefined}
    >
      <legend className={styles.legend}>{legend}</legend>
      <div className={styles.options}>
        {options.map((option) => (
          <label key={option.value} className={styles.option}>
            <input
              type="radio"
              name={name}
              value={option.value}
              defaultChecked={option.value === defaultValue}
              // Only when asked: keeps the group usable in a Server Component.
              onChange={
                onValueChange && ((event) => onValueChange(event.target.value))
              }
              className={styles.radio}
            />
            {option.label}
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
