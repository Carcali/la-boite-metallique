import Link from "next/link";

import styles from "../../status.module.scss";

// Shown by notFound() in /chapters/[id] and /chapters/[id]/edit.
export default function ChapterNotFound() {
  return (
    <div className={styles.panel}>
      <h1 className={styles.title}>Chapitre introuvable</h1>
      <p className={styles.message}>
        Ce chapitre n’existe pas ou a été supprimé.
      </p>
      <Link href="/chapters">Voir tous les chapitres</Link>
    </div>
  );
}
