import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import styles from "./page-header.module.scss";

type PageHeaderProps = {
  title: string;
  description?: ReactNode;
  /** Link back to the parent page ("Tous les lieux"). */
  back?: { href: string; label: string };
  /** Buttons shown next to the title (add, edit…). */
  actions?: ReactNode;
};

// Top of every page: title, optional back link, description and actions.
export function PageHeader({
  title,
  description,
  back,
  actions,
}: PageHeaderProps) {
  return (
    <header className={styles.header}>
      {back && (
        <Link href={back.href} className={styles.back}>
          <ChevronLeft aria-hidden size={16} />
          {back.label}
        </Link>
      )}
      <div className={styles.row}>
        <h1 className={styles.title}>{title}</h1>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
      {description && <p className={styles.description}>{description}</p>}
    </header>
  );
}
