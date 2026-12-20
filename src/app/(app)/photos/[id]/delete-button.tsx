"use client";

import { DeleteDialog } from "@/components/delete-dialog";
import type { DeleteState } from "@/lib/action-state";

type DeletePhotoButtonProps = {
  /** deletePhoto bound to the photo's id. */
  action: (state: DeleteState) => Promise<DeleteState>;
  photoLabel: string;
  /** What goes with the photo (describePhotoDeletion()). */
  description: string;
};

// Delete, after confirmation (super admin). The dialog says first what goes
// with the photo: its appearances, and the portrait of the records it was.
export function DeletePhotoButton({
  action,
  photoLabel,
  description,
}: DeletePhotoButtonProps) {
  return (
    <DeleteDialog
      action={action}
      title={`Supprimer la photo « ${photoLabel} » ?`}
      description={description}
    />
  );
}
