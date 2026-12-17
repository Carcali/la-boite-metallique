"use client";

import { DeleteDialog } from "@/components/delete-dialog";
import type { DeleteState } from "@/lib/action-state";

type RemoveLinkButtonProps = {
  /** deleteRelationship bound to the person's id and the link's id. */
  action: (state: DeleteState) => Promise<DeleteState>;
  personName: string;
  relativeName: string;
};

// Removes a family link, after confirmation. Both records stay.
export function RemoveLinkButton({
  action,
  personName,
  relativeName,
}: RemoveLinkButtonProps) {
  return (
    <DeleteDialog
      action={action}
      title={`Retirer le lien entre ${personName} et ${relativeName} ?`}
      description="Les deux fiches sont conservées : seul ce lien familial est retiré."
      actionLabel="Retirer"
      triggerAccessibleLabel={`Retirer le lien avec ${relativeName}`}
      isCompact
    />
  );
}
