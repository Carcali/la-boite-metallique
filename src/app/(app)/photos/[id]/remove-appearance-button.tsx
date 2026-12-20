"use client";

import { DeleteDialog } from "@/components/delete-dialog";
import type { DeleteState } from "@/lib/action-state";

type RemoveAppearanceButtonProps = {
  /** deleteAppearance bound to the photo's and the person's ids. */
  action: (state: DeleteState) => Promise<DeleteState>;
  personName: string;
  /** The photo is the person's portrait: it goes too. */
  isPortrait: boolean;
};

// Removes someone from a photo, after confirmation (editors): a correction,
// the record stays.
export function RemoveAppearanceButton({
  action,
  personName,
  isPortrait,
}: RemoveAppearanceButtonProps) {
  return (
    <DeleteDialog
      action={action}
      title={`Retirer ${personName} de la photo ?`}
      description={
        isPortrait
          ? `${personName} ne sera plus identifié·e sur cette photo, et sa fiche perd son portrait (cette photo). La fiche est conservée.`
          : `${personName} ne sera plus identifié·e sur cette photo. La fiche est conservée.`
      }
      actionLabel="Retirer"
      triggerAccessibleLabel={`Retirer ${personName} de la photo`}
      isCompact
    />
  );
}
