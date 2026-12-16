import Link from "next/link";

import styles from "../../status.module.scss";

// Shown by notFound() in /people/[id] and /people/[id]/edit.
export default function PersonNotFound() {
  return (
    <div className={styles.panel}>
      <h1 className={styles.title}>Fiche introuvable</h1>
      <p className={styles.message}>
        Cette fiche n’existe pas ou a été supprimée.
      </p>
      <Link href="/people">Voir toutes les personnes</Link>
    </div>
  );
}
