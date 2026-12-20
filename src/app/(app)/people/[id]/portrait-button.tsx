"use client";

import { UserRound } from "lucide-react";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import type { PortraitState } from "@/lib/people/actions";

import styles from "./person-photos.module.scss";

type PortraitButtonProps = {
  /** setPortrait bound to the person's and the photo's ids. */
  action: (state: PortraitState) => Promise<PortraitState>;
  photoLabel: string;
};

// Makes a photo the person's portrait (the thumbnail of their record).
export function PortraitButton({ action, photoLabel }: PortraitButtonProps) {
  const [state, formAction, isPending] = useActionState(action, {});

  return (
    <form action={formAction} className={styles.portraitForm}>
      <Button
        type="submit"
        variant="ghost"
        size="sm"
        disabled={isPending}
        aria-label={`Choisir « ${photoLabel} » comme portrait`}
      >
        <UserRound aria-hidden size={14} />
        {isPending ? "Enregistrement…" : "Choisir comme portrait"}
      </Button>
      {state.error && (
        <p role="alert" className={styles.error}>
          {state.error}
        </p>
      )}
    </form>
  );
}
