import { PageHeader } from "./page-header";
import styles from "./page-loading.module.scss";

type PageLoadingProps = {
  /** Title of the page being loaded, when it is known in advance. */
  title?: string;
};

// Content of a loading.tsx file. Every page reads the session at request time:
// with its own loading.tsx, navigating to it shows this at once (an "instant
// navigation") instead of waiting for the server.
export function PageLoading({ title }: PageLoadingProps) {
  return (
    <>
      {title && <PageHeader title={title} />}
      <p className={styles.message} role="status">
        Chargement…
      </p>
    </>
  );
}
