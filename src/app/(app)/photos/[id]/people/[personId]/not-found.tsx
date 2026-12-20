import Link from "next/link";

import styles from "../../../../status.module.scss";

// Shown by notFound() in /photos/[id]/people/[personId]/edit.
export default function AppearanceNotFound() {
  return (
    <div className={styles.panel}>
      <h1 className={styles.title}>Identification introuvable</h1>
      <p className={styles.message}>
        Cette personne n’est pas identifiée sur cette photo, ou en a été
        retirée.
      </p>
      <Link href="/gallery">Voir la galerie</Link>
    </div>
  );
}
