import Link from "next/link";

import styles from "../../status.module.scss";

// Shown by notFound() in /photos/[id] and the pages below it.
export default function PhotoNotFound() {
  return (
    <div className={styles.panel}>
      <h1 className={styles.title}>Photo introuvable</h1>
      <p className={styles.message}>
        Cette photo n’existe pas ou a été supprimée.
      </p>
      <Link href="/gallery">Voir la galerie</Link>
    </div>
  );
}
