"use client";

import { useId, useState } from "react";

import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  DATE_PRECISION_LABELS,
  DATE_PRECISIONS,
  EMPTY_FUZZY_DATE_FORM,
  FORM_DECADES,
  MONTH_NAMES,
  type FuzzyDateFormValues,
} from "@/lib/dates";

import styles from "./fuzzy-date-field.module.scss";

type FuzzyDateFieldProps = {
  /** Field prefix: the form sends "<name>.precision", "<name>.year"… */
  name: string;
  legend: string;
  defaultValue?: FuzzyDateFormValues;
  /** Error messages from validation; the first one is shown. */
  errors?: string[];
};

// Guided entry of a fuzzy date (docs/PROJET.md, §4): first how precise the date
// is, then only the fields that precision needs. Read on the server with
// readFuzzyDateForm() and validated with optionalFuzzyDateSchema.
export function FuzzyDateField({
  name,
  legend,
  defaultValue = EMPTY_FUZZY_DATE_FORM,
  errors,
}: FuzzyDateFieldProps) {
  const [precision, setPrecision] = useState(defaultValue.precision);
  // Generated, not taken from the name: see FormField.
  const baseId = useId();
  const id = (field: string) => `${baseId}-${field}`;
  const errorId = id("error");
  const error = errors?.[0];
  const invalid = error ? { "aria-invalid": true as const } : {};

  return (
    <fieldset
      className={styles.fieldset}
      aria-describedby={error ? errorId : undefined}
    >
      <legend className={styles.legend}>{legend}</legend>
      <div className={styles.row}>
        <FormField id={id("precision")} label="Précision">
          {(control) => (
            <Select
              {...control}
              name={`${name}.precision`}
              value={precision}
              onChange={(event) => setPrecision(event.target.value)}
            >
              <option value="">Date inconnue</option>
              {DATE_PRECISIONS.map((value) => (
                <option key={value} value={value}>
                  {DATE_PRECISION_LABELS[value]}
                </option>
              ))}
            </Select>
          )}
        </FormField>

        {precision === "day" && (
          <FormField id={id("day")} label="Jour">
            {(control) => (
              <Input
                {...control}
                {...invalid}
                name={`${name}.day`}
                inputMode="numeric"
                autoComplete="off"
                defaultValue={defaultValue.day}
                className={styles.short}
              />
            )}
          </FormField>
        )}

        {(precision === "day" || precision === "month") && (
          <FormField id={id("month")} label="Mois">
            {(control) => (
              <Select
                {...control}
                {...invalid}
                name={`${name}.month`}
                defaultValue={defaultValue.month}
              >
                <option value="">—</option>
                {MONTH_NAMES.map((month, index) => (
                  <option key={month} value={index + 1}>
                    {month}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
        )}

        {(precision === "day" ||
          precision === "month" ||
          precision === "year" ||
          precision === "circa") && (
          <FormField
            id={id("year")}
            label={precision === "circa" ? "Vers l’année" : "Année"}
          >
            {(control) => (
              <Input
                {...control}
                {...invalid}
                name={`${name}.year`}
                inputMode="numeric"
                autoComplete="off"
                placeholder="1958"
                defaultValue={defaultValue.year}
                className={styles.short}
              />
            )}
          </FormField>
        )}

        {precision === "decade" && (
          <FormField id={id("decade")} label="Décennie">
            {(control) => (
              <Select
                {...control}
                {...invalid}
                name={`${name}.decade`}
                defaultValue={defaultValue.decade}
              >
                <option value="">—</option>
                {FORM_DECADES.map((decade) => (
                  <option key={decade} value={decade}>
                    années {decade}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
        )}
      </div>
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
