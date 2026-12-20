import "server-only";

import { and, asc, count, eq, getTableColumns, ne, sql } from "drizzle-orm";

import { db, type Transaction } from "@/db";
import { chapters, type Chapter } from "@/db/schema/chapters";
import { photos } from "@/db/schema/photos";

export type ChapterListItem = Chapter & { photoCount: number };

// Book order; same sort_order (two chapters added at the same time): oldest first.
const bookOrder = [asc(chapters.sortOrder), asc(chapters.id)];

/** Every chapter, in book order, with its number of photos. */
export async function listChapters(): Promise<ChapterListItem[]> {
  return db
    .select({ ...getTableColumns(chapters), photoCount: count(photos.id) })
    .from(chapters)
    .leftJoin(photos, eq(photos.chapterId, chapters.id))
    .groupBy(chapters.id)
    .orderBy(...bookOrder);
}

/** Every chapter, as offered in a chapter field: "3. Les vacances", in book order. */
export async function listChapterOptions(): Promise<
  { id: number; label: string }[]
> {
  const rows = await db
    .select({ id: chapters.id, title: chapters.title })
    .from(chapters)
    .orderBy(...bookOrder);
  return rows.map((row, index) => ({
    id: row.id,
    label: `${index + 1}. ${row.title}`,
  }));
}

/**
 * The ids of every chapter, in book order, locked until the end of the
 * transaction (FOR UPDATE): a second save of the order waits for this one,
 * then reads the order it wrote.
 */
export async function lockChapterOrder(tx: Transaction): Promise<number[]> {
  const rows = await tx
    .select({ id: chapters.id })
    .from(chapters)
    .orderBy(...bookOrder)
    .for("update");
  return rows.map((row) => row.id);
}

export async function getChapter(id: number): Promise<Chapter | null> {
  const [chapter] = await db.select().from(chapters).where(eq(chapters.id, id));
  return chapter ?? null;
}

/** "Chapitre 3 sur 8": the chapter's place in the book. */
export async function getChapterPosition(
  chapter: Chapter,
): Promise<{ position: number; total: number }> {
  const [[before], [all]] = await Promise.all([
    db
      .select({ value: count() })
      .from(chapters)
      .where(
        sql`(${chapters.sortOrder}, ${chapters.id}) < (${chapter.sortOrder}, ${chapter.id})`,
      ),
    db.select({ value: count() }).from(chapters),
  ]);
  return { position: before.value + 1, total: all.value };
}

export async function countChapterPhotos(id: number): Promise<number> {
  const [result] = await db
    .select({ value: count() })
    .from(photos)
    .where(eq(photos.chapterId, id));
  return result.value;
}

/**
 * The chapter that already has this title (case ignored), other than
 * `exceptId` (the chapter being edited), or null.
 */
export async function findChapterByTitle(
  title: string,
  exceptId?: number,
): Promise<Pick<Chapter, "id" | "title"> | null> {
  const sameTitle = sql`lower(${chapters.title}) = lower(${title})`;
  const [chapter] = await db
    .select({ id: chapters.id, title: chapters.title })
    .from(chapters)
    .where(exceptId ? and(sameTitle, ne(chapters.id, exceptId)) : sameTitle);
  return chapter ?? null;
}
