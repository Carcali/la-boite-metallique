import type { ComponentProps } from "react";

import { FormField } from "./form-field";
import { Input } from "./input";

type FieldProps = ComponentProps<"input"> & {
  name: string;
  label: string;
  /** Help text under the field ("Ex. 45,764"). */
  hint?: string;
  /** Error messages from validation; the first one is shown. */
  errors?: string[];
};

// A labelled text input with its hint and error message.
export function Field({
  label,
  hint,
  errors,
  id,
  name,
  ...inputProps
}: FieldProps) {
  return (
    <FormField id={id ?? name} label={label} hint={hint} errors={errors}>
      {(control) => <Input name={name} {...control} {...inputProps} />}
    </FormField>
  );
}
