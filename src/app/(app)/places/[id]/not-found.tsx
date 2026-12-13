import Link from "next/link";

import styles from "../../status.module.scss";

// Shown by notFound() in /places/[id] and /places/[id]/edit.
export default function PlaceNotFound() {
  return (
    <div className={styles.panel}>
      <h1 className={styles.title}>Lieu introuvable</h1>
      <p className={styles.message}>Ce lieu n’existe pas ou a été supprimé.</p>
      <Link href="/places">Voir tous les lieux</Link>
    </div>
  );
}
