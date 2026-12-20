import { Plus } from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button-link";
import { reorderChapters } from "@/lib/chapters/actions";
import { listChapters } from "@/lib/chapters/queries";
import { requireUser } from "@/lib/guards";
import { canEdit } from "@/lib/roles";

import { ChapterList } from "./chapter-list";

export const metadata: Metadata = {
  title: "Chapitres",
};

// Browse: the book's "chemin de fer", in order. No search nor pagination: a
// book has a few dozen chapters at most, and the order is changed on one page.
export default async function ChaptersPage() {
  const user = await requireUser();
  const chapters = await listChapters();
  const canReorder = canEdit(user.role);
  const addButton = canReorder && (
    <ButtonLink href="/chapters/new">
      <Plus aria-hidden size={16} />
      Ajouter un chapitre
    </ButtonLink>
  );

  return (
    <>
      <PageHeader
        title="Chapitres"
        description="Le chemin de fer du livre : ses chapitres, dans l’ordre."
        actions={addButton}
      />

      {chapters.length === 0 ? (
        <EmptyState
          title="Aucun chapitre pour l’instant."
          description="Les chapitres regroupent les photos du livre et fixent leur ordre."
          action={addButton}
        />
      ) : (
        <ChapterList
          chapters={chapters}
          // Only editors may reorder; the action checks it again.
          reorderAction={canReorder ? reorderChapters : null}
        />
      )}
    </>
  );
}
