"use client";

import { Trash2 } from "lucide-react";
import { useActionState, type ReactNode } from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { DeleteState } from "@/lib/action-state";

import styles from "./delete-dialog.module.scss";

type DeleteDialogProps = {
  /** The delete action, bound to the entity's id: deleteX.bind(null, id). */
  action: (state: DeleteState) => Promise<DeleteState>;
  /** "Supprimer « Lyon » ?" */
  title: string;
  /** What deleting does, shown when it is allowed. */
  description: ReactNode;
  /** Why deleting is not allowed (the entity is still used), otherwise null. */
  blockedReason?: string | null;
  /** Text of the button that opens the dialog and confirms ("Retirer"). */
  actionLabel?: string;
  /** Read by screen readers when the button alone is ambiguous in a list. */
  triggerAccessibleLabel?: string;
  /** Smaller button, inside a list. */
  isCompact?: boolean;
};

// "Supprimer" button and its confirmation dialog, shared by every BREAD. When
// deleting is not allowed, the dialog says why instead; the action checks it
// again on the server and its error, if any, is shown the same way.
export function DeleteDialog({
  action,
  title,
  description,
  blockedReason,
  actionLabel = "Supprimer",
  triggerAccessibleLabel,
  isCompact = false,
}: DeleteDialogProps) {
  const [state, formAction, isPending] = useActionState(action, {});
  const error = state.error ?? blockedReason;

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant={isCompact ? "ghost" : "secondary"}
          size={isCompact ? "sm" : "md"}
          aria-label={triggerAccessibleLabel}
        >
          <Trash2 aria-hidden size={isCompact ? 14 : 16} />
          {actionLabel}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        {error ? (
          <AlertDialogDescription className={styles.error}>
            {error}
          </AlertDialogDescription>
        ) : (
          <AlertDialogDescription>{description}</AlertDialogDescription>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel asChild>
            <Button variant="secondary">{error ? "Fermer" : "Annuler"}</Button>
          </AlertDialogCancel>
          {!error && (
            // A plain submit button, not AlertDialogAction: the dialog stays
            // open while the server deletes, and shows an error if it refuses.
            <form action={formAction}>
              <Button type="submit" variant="danger" disabled={isPending}>
                {isPending ? "Suppression…" : actionLabel}
              </Button>
            </form>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
