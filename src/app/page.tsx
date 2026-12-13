import styles from "./page.module.scss";

export default function HomePage() {
  return (
    <main className={styles.main}>
      <h1 className={styles.title}>La boite métallique</h1>
      <p className={styles.subtitle}>
        Les photos de famille, bientôt cataloguées ici.
      </p>
    </main>
  );
}
