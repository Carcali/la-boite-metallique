"use client";

import { DeleteDialog } from "@/components/delete-dialog";
import type { DeleteState } from "@/lib/action-state";
import { describePhotoCount } from "@/lib/chapters/order";

type DeleteChapterButtonProps = {
  /** deleteChapter bound to the chapter's id. */
  action: (state: DeleteState) => Promise<DeleteState>;
  chapterTitle: string;
  photoCount: number;
};

// Delete, after confirmation. The photos stay: they go back to "no chapter"
// (docs/PROJET.md, §3), and the dialog says so.
export function DeleteChapterButton({
  action,
  chapterTitle,
  photoCount,
}: DeleteChapterButtonProps) {
  const photos =
    photoCount === 0
      ? "Il ne contient aucune photo."
      : photoCount === 1
        ? "Sa photo n’est pas supprimée : elle repassera « sans chapitre »."
        : `Ses ${describePhotoCount(photoCount)} ne sont pas supprimées : elles repasseront « sans chapitre ».`;

  return (
    <DeleteDialog
      action={action}
      title={`Supprimer « ${chapterTitle} » ?`}
      description={`Le chapitre sera définitivement supprimé. ${photos}`}
    />
  );
}
