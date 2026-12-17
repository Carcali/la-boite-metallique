import Link from "next/link";

import styles from "../../../../status.module.scss";

// Shown by notFound() in /people/[id]/relationships/[relationshipId]/edit.
export default function RelationshipNotFound() {
  return (
    <div className={styles.panel}>
      <h1 className={styles.title}>Lien introuvable</h1>
      <p className={styles.message}>
        Ce lien familial n’existe pas ou a été retiré.
      </p>
      <Link href="/people">Voir toutes les personnes</Link>
    </div>
  );
}
