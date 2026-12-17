"use client";

import { SuggestionInput } from "@/components/suggestion-input";

type PlaceInputProps = {
  name: string;
  label: string;
  /** Labels of the known places (see buildPlaceOptions()). */
  placeLabels: string[];
  defaultValue?: string;
  /** Error messages from validation; the first one is shown. */
  errors?: string[];
};

// A place field: while typing, the browser suggests the known places. A name
// that matches none creates a new place on save, and the field says so
// beforehand. Read on the server with resolvePlaceIds().
export function PlaceInput({ placeLabels, ...props }: PlaceInputProps) {
  return (
    <SuggestionInput
      {...props}
      suggestions={placeLabels}
      hint="Choisissez un lieu proposé, ou tapez le nom d’un nouveau lieu."
      unknownHint="« {typed} » n’est pas encore un lieu connu : il sera créé à l’enregistrement."
    />
  );
}
