import { Images, Pencil } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button-link";
import { deleteChapter } from "@/lib/chapters/actions";
import { describePhotoCount } from "@/lib/chapters/order";
import {
  countChapterPhotos,
  getChapter,
  getChapterPosition,
} from "@/lib/chapters/queries";
import { requireUser } from "@/lib/guards";
import { serializeGallerySearchParams } from "@/lib/photos/search-params";
import { canDelete, canEdit } from "@/lib/roles";
import { parseId } from "@/lib/validation";

import styles from "./chapter.module.scss";
import { DeleteChapterButton } from "./delete-button";

export async function generateMetadata({
  params,
}: PageProps<"/chapters/[id]">): Promise<Metadata> {
  // It reads the database too: same check as the page.
  await requireUser();
  const id = parseId((await params).id);
  const chapter = id ? await getChapter(id) : null;
  return { title: chapter?.title ?? "Chapitre introuvable" };
}

// Read.
export default async function ChapterPage({
  params,
}: PageProps<"/chapters/[id]">) {
  const user = await requireUser();
  const id = parseId((await params).id);
  if (!id) notFound();
  const chapter = await getChapter(id);
  if (!chapter) notFound();
  const [{ position, total }, photoCount] = await Promise.all([
    getChapterPosition(chapter),
    countChapterPhotos(chapter.id),
  ]);

  return (
    <>
      <PageHeader
        title={chapter.title}
        description={`Chapitre ${position} sur ${total}`}
        back={{ href: "/chapters", label: "Tous les chapitres" }}
        actions={
          <>
            {photoCount > 0 && (
              <ButtonLink
                href={serializeGallerySearchParams("/gallery", {
                  chapter: chapter.id,
                })}
                variant="secondary"
              >
                <Images aria-hidden size={16} />
                Voir les photos
              </ButtonLink>
            )}
            {canEdit(user.role) && (
              <ButtonLink
                href={`/chapters/${chapter.id}/edit`}
                variant="secondary"
              >
                <Pencil aria-hidden size={16} />
                Modifier
              </ButtonLink>
            )}
            {canDelete(user.role) && (
              <DeleteChapterButton
                // The id is fixed on the server (CLAUDE.md, rule 6).
                action={deleteChapter.bind(null, chapter.id)}
                chapterTitle={chapter.title}
                photoCount={photoCount}
              />
            )}
          </>
        }
      />

      <dl className={styles.details}>
        <div className={styles.item}>
          <dt>Description</dt>
          <dd className={styles.description}>
            {chapter.description ?? (
              <span className={styles.missing}>Non renseignée</span>
            )}
          </dd>
        </div>
        <div className={styles.item}>
          <dt>Photos</dt>
          <dd>{describePhotoCount(photoCount)}</dd>
        </div>
      </dl>
    </>
  );
}
