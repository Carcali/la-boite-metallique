import type { ComponentProps } from "react";

import styles from "./textarea.module.scss";

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={[styles.textarea, className].filter(Boolean).join(" ")}
      {...props}
    />
  );
}
