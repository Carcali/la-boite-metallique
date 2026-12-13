"use client";

import { Trash2 } from "lucide-react";
import { useActionState } from "react";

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
import type { DeletePlaceState } from "@/lib/places/actions";

import styles from "./delete-button.module.scss";

type DeletePlaceButtonProps = {
  /** deletePlace bound to the place's id. */
  action: (state: DeletePlaceState) => Promise<DeletePlaceState>;
  placeName: string;
  /** "12 photos et 1 naissance" when the place is used, otherwise null. */
  usageText: string | null;
};

// Delete, after confirmation. A used place cannot be deleted: the dialog says
// why. The action checks it again on the server.
export function DeletePlaceButton({
  action,
  placeName,
  usageText,
}: DeletePlaceButtonProps) {
  const [state, formAction, isPending] = useActionState(action, {});
  const error =
    state.error ??
    (usageText &&
      `Ce lieu ne peut pas être supprimé : il est utilisé par ${usageText}. Retirez-le d’abord de ces fiches.`);

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="secondary">
          <Trash2 aria-hidden size={16} />
          Supprimer
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>Supprimer « {placeName} » ?</AlertDialogTitle>
        {error ? (
          <AlertDialogDescription className={styles.error}>
            {error}
          </AlertDialogDescription>
        ) : (
          <AlertDialogDescription>
            Le lieu sera définitivement supprimé.
          </AlertDialogDescription>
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
                {isPending ? "Suppression…" : "Supprimer"}
              </Button>
            </form>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
