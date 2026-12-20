import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { updateChapter } from "@/lib/chapters/actions";
import { getChapter } from "@/lib/chapters/queries";
import { toChapterFormValues } from "@/lib/chapters/validation";
import { requireRole } from "@/lib/guards";
import { EDITOR_ROLES } from "@/lib/roles";
import { parseId } from "@/lib/validation";

import { ChapterForm } from "../../chapter-form";

export const metadata: Metadata = {
  title: "Modifier un chapitre",
};

// Edit.
export default async function EditChapterPage({
  params,
}: PageProps<"/chapters/[id]/edit">) {
  await requireRole(...EDITOR_ROLES);
  const id = parseId((await params).id);
  if (!id) notFound();
  const chapter = await getChapter(id);
  if (!chapter) notFound();

  return (
    <>
      <PageHeader
        title={`Modifier « ${chapter.title} »`}
        back={{ href: `/chapters/${chapter.id}`, label: chapter.title }}
      />
      <ChapterForm
        // The id is fixed on the server (CLAUDE.md, rule 6).
        action={updateChapter.bind(null, chapter.id)}
        initialValues={toChapterFormValues(chapter)}
        submitLabel="Enregistrer"
        cancelHref={`/chapters/${chapter.id}`}
      />
    </>
  );
}
