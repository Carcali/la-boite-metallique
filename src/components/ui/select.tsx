import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

import styles from "./select.module.scss";

// A native drop-down list, styled. Native on purpose for form fields: it works
// with FormData, the keyboard and the phone's own picker without extra code.
export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <span className={styles.wrapper}>
      <select
        className={[styles.select, className].filter(Boolean).join(" ")}
        {...props}
      />
      <ChevronDown aria-hidden size={16} className={styles.icon} />
    </span>
  );
}
