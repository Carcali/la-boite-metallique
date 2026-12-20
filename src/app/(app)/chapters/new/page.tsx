import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { createChapter } from "@/lib/chapters/actions";
import { requireRole } from "@/lib/guards";
import { EDITOR_ROLES } from "@/lib/roles";

import { ChapterForm } from "../chapter-form";

export const metadata: Metadata = {
  title: "Nouveau chapitre",
};

// Add. The new chapter goes at the end of the book.
export default async function NewChapterPage() {
  await requireRole(...EDITOR_ROLES);

  return (
    <>
      <PageHeader
        title="Nouveau chapitre"
        description="Il sera ajouté à la fin du livre : vous pourrez ensuite le déplacer."
        back={{ href: "/chapters", label: "Tous les chapitres" }}
      />
      <ChapterForm
        action={createChapter}
        submitLabel="Ajouter le chapitre"
        cancelHref="/chapters"
      />
    </>
  );
}
