"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";

import styles from "./status.module.scss";

// Shown when a signed-in page fails to render.
export default function AppError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className={styles.panel} role="alert">
      <h1 className={styles.title}>Une erreur est survenue</h1>
      <p className={styles.message}>
        La page n’a pas pu s’afficher. Réessayez dans un instant.
      </p>
      <Button onClick={retry}>Réessayer</Button>
    </div>
  );
}
