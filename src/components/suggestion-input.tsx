"use client";

import { useId, useState } from "react";

import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { normalizeLabel } from "@/lib/labels";

type SuggestionInputProps = {
  name: string;
  label: string;
  /** Labels suggested while typing (see buildUniqueOptions()). */
  suggestions: string[];
  /** Help text while the field is empty or matches a suggestion. */
  hint: string;
  /** Help text when the typed text matches no suggestion; {typed} is replaced. */
  unknownHint: string;
  defaultValue?: string;
  /** Error messages from validation; the first one is shown. */
  errors?: string[];
};

// A text field with suggestions (a native <datalist>): the browser offers the
// known labels while typing. When the text matches none, the hint says what
// will happen on save. Used by PlaceInput and the family links form.
export function SuggestionInput({
  name,
  label,
  suggestions,
  hint,
  unknownHint,
  defaultValue = "",
  errors,
}: SuggestionInputProps) {
  const [value, setValue] = useState(defaultValue);
  const listId = useId();
  const typed = value.trim();
  const isUnknown =
    typed !== "" &&
    !suggestions.some(
      (suggestion) => normalizeLabel(suggestion) === normalizeLabel(typed),
    );

  return (
    <FormField
      label={label}
      errors={errors}
      hint={
        // Read aloud when it changes (aria-live).
        <span aria-live="polite">
          {isUnknown ? unknownHint.replace("{typed}", typed) : hint}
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
            {suggestions.map((suggestion) => (
              <option key={suggestion} value={suggestion} />
            ))}
          </datalist>
        </>
      )}
    </FormField>
  );
}
