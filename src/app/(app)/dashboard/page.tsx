import type { Metadata } from "next";

import { requireUser } from "@/lib/guards";

import styles from "./dashboard.module.scss";

export const metadata: Metadata = {
  title: "Tableau de bord",
};

export default async function DashboardPage() {
  const user = await requireUser();
  const firstName = user.name.split(" ")[0];

  return (
    <section className={styles.welcome}>
      <h1 className={styles.title}>Bonjour {firstName}</h1>
      <p className={styles.text}>
        Bienvenue dans La boite métallique. Les photos, les personnes et l’arbre
        arriveront ici bientôt.
      </p>
    </section>
  );
}
