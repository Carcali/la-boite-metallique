import type { ComponentProps } from "react";

import styles from "./table.module.scss";

// A plain HTML table with the app's styles. It scrolls sideways on small screens.
export function Table({ className, ...props }: ComponentProps<"table">) {
  return (
    <div className={styles.wrapper}>
      <table
        className={[styles.table, className].filter(Boolean).join(" ")}
        {...props}
      />
    </div>
  );
}
