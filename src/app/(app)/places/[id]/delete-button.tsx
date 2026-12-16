"use client";

import { DeleteDialog } from "@/components/delete-dialog";
import type { DeleteState } from "@/lib/action-state";

type DeletePlaceButtonProps = {
  /** deletePlace bound to the place's id. */
  action: (state: DeleteState) => Promise<DeleteState>;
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
  return (
    <DeleteDialog
      action={action}
      title={`Supprimer « ${placeName} » ?`}
      description="Le lieu sera définitivement supprimé."
      blockedReason={
        usageText &&
        `Ce lieu ne peut pas être supprimé : il est utilisé par ${usageText}. Retirez-le d’abord de ces fiches.`
      }
    />
  );
}
