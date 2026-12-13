import type { Metadata } from "next";
import Link from "next/link";

import { requireUser } from "@/lib/guards";

import styles from "../status.module.scss";

export const metadata: Metadata = {
  title: "Accès refusé",
};

// Target of requireRole() when the user's role is not allowed.
export default async function ForbiddenPage() {
  await requireUser();

  return (
    <div className={styles.panel}>
      <h1 className={styles.title}>Accès refusé</h1>
      <p className={styles.message}>
        Votre compte n’a pas les droits nécessaires pour cette page.
      </p>
      <Link href="/dashboard">Retour au tableau de bord</Link>
    </div>
  );
}
