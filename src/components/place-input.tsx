"use client";

import { useState } from "react";

import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { normalizeLabel } from "@/lib/places/options";

type PlaceInputProps = {
  name: string;
  label: string;
  /** Labels of the known places (see buildPlaceOptions()). */
  placeLabels: string[];
  defaultValue?: string;
  /** Error messages from validation; the first one is shown. */
  errors?: string[];
};

// A place field: while typing, the browser suggests the known places (a native
// <datalist>). A name that matches none creates a new place on save, and the
// field says so beforehand. Read on the server with resolvePlaceIds().
export function PlaceInput({
  name,
  label,
  placeLabels,
  defaultValue = "",
  errors,
}: PlaceInputProps) {
  const [value, setValue] = useState(defaultValue);
  const listId = `${name}-options`;
  const typed = value.trim();
  const isNew =
    typed !== "" &&
    !placeLabels.some(
      (placeLabel) => normalizeLabel(placeLabel) === normalizeLabel(typed),
    );

  return (
    <FormField
      id={name}
      label={label}
      errors={errors}
      hint={
        // Read aloud when it changes (aria-live).
        <span aria-live="polite">
          {isNew
            ? `« ${typed} » n’est pas encore un lieu connu : il sera créé à l’enregistrement.`
            : "Choisissez un lieu proposé, ou tapez le nom d’un nouveau lieu."}
        </span>
      }
    >
      {(control) => (
        <>
          <Input
            {...control}
            name={name}
            list={listId}
            autoComplete="off"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
          <datalist id={listId}>
            {placeLabels.map((placeLabel) => (
              <option key={placeLabel} value={placeLabel} />
            ))}
          </datalist>
        </>
      )}
    </FormField>
  );
}
