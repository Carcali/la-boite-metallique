import type { ReactNode } from "react";

import styles from "./empty-state.module.scss";

type EmptyStateProps = {
  title: string;
  description?: ReactNode;
  /** What to do next (usually an "add" button). */
  action?: ReactNode;
};

// Shown instead of an empty list.
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className={styles.empty}>
      <p className={styles.title}>{title}</p>
      {description && <p className={styles.description}>{description}</p>}
      {action}
    </div>
  );
}
