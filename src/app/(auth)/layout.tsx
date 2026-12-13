import styles from "./auth-layout.module.scss";

// Public pages (login, and later password reset and invitations):
// a centered card, no navigation.
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <p className={styles.brand}>La boite métallique</p>
        {children}
      </div>
    </main>
  );
}
