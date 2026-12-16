"use client";

import { DeleteDialog } from "@/components/delete-dialog";
import type { DeleteState } from "@/lib/action-state";

type DeletePersonButtonProps = {
  /** deletePerson bound to the person's id. */
  action: (state: DeleteState) => Promise<DeleteState>;
  personName: string;
  /** "3 apparitions sur des photos et 1 lien familial", or null. */
  linksText: string | null;
};

// Delete, after confirmation. Unlike a place, a person is always deleted: their
// appearances and family links go with them (docs/PROJET.md, §3), and the
// dialog says so first.
export function DeletePersonButton({
  action,
  personName,
  linksText,
}: DeletePersonButtonProps) {
  return (
    <DeleteDialog
      action={action}
      title={`Supprimer la fiche de ${personName} ?`}
      description={
        linksText
          ? `La fiche sera définitivement supprimée, ainsi que ${linksText}. Les photos et les autres fiches sont conservées.`
          : "La fiche sera définitivement supprimée."
      }
    />
  );
}
