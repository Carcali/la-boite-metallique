import styles from "./status.module.scss";

// Shown while a signed-in page loads (it reads the session at request time).
export default function Loading() {
  return (
    <p className={styles.message} role="status">
      Chargement…
    </p>
  );
}
