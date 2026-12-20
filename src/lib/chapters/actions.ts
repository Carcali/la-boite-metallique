"use server";

import { eq, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import { isUniqueViolation } from "@/db/errors";
import { chapters } from "@/db/schema/chapters";
import type { DeleteState } from "@/lib/action-state";
import { requireRole } from "@/lib/guards";
import { DELETER_ROLES, EDITOR_ROLES } from "@/lib/roles";
import { idSchema } from "@/lib/validation";

import { canSaveOrder, toSortOrders } from "./order";
import { findChapterByTitle, lockChapterOrder } from "./queries";
import {
  chapterOrderSchema,
  chapterSchema,
  readChapterForm,
  type ChapterFormState,
  type ChapterFormValues,
} from "./validation";

// Every write follows the same steps (CLAUDE.md, "BREAD"):
// rights → zod validation → query → revalidatePath → redirect.

const CHAPTER_NOT_FOUND =
  "Ce chapitre n’existe plus : il a peut-être été supprimé.";

function duplicateTitle(
  title: string,
  values: ChapterFormValues,
): ChapterFormState {
  return {
    errors: {
      title: [
        `Un chapitre s’appelle déjà « ${title} » : choisissez un autre titre, ou utilisez ce chapitre.`,
      ],
    },
    values,
  };
}

export async function createChapter(
  _previousState: ChapterFormState,
  formData: FormData,
): Promise<ChapterFormState> {
  await requireRole(...EDITOR_ROLES);

  const values = readChapterForm(formData);
  const parsed = chapterSchema.safeParse(values);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const existing = await findChapterByTitle(parsed.data.title);
  if (existing) return duplicateTitle(existing.title, values);

  let chapterId: number;
  try {
    chapterId = await db.transaction(async (tx) => {
      // A new chapter goes at the end of the book.
      const [{ last }] = await tx
        .select({ last: max(chapters.sortOrder) })
        .from(chapters);
      const [chapter] = await tx
        .insert(chapters)
        .values({ ...parsed.data, sortOrder: (last ?? 0) + 1 })
        .returning({ id: chapters.id });
      return chapter.id;
    });
  } catch (error) {
    // Same title saved in the meantime: the unique index refuses it.
    if (isUniqueViolation(error)) {
      return duplicateTitle(parsed.data.title, values);
    }
    throw error;
  }

  revalidatePath("/chapters", "layout");
  redirect(`/chapters/${chapterId}`);
}

/** Bound to the chapter's id in the edit page: updateChapter.bind(null, id). */
export async function updateChapter(
  id: number,
  _previousState: ChapterFormState,
  formData: FormData,
): Promise<ChapterFormState> {
  await requireRole(...EDITOR_ROLES);

  // Bound arguments travel through the browser: they are checked like the rest.
  const chapterId = idSchema.parse(id);
  const values = readChapterForm(formData);
  const parsed = chapterSchema.safeParse(values);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const existing = await findChapterByTitle(parsed.data.title, chapterId);
  if (existing) return duplicateTitle(existing.title, values);

  let updated: { id: number }[];
  try {
    updated = await db
      .update(chapters)
      .set(parsed.data)
      .where(eq(chapters.id, chapterId))
      .returning({ id: chapters.id });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return duplicateTitle(parsed.data.title, values);
    }
    throw error;
  }
  if (updated.length === 0) {
    return { formError: CHAPTER_NOT_FOUND, values };
  }

  revalidatePath("/chapters", "layout");
  redirect(`/chapters/${chapterId}`);
}

export type ReorderState = {
  error?: string;
  /** The list changed meanwhile: the page must show it again. */
  isOutdated?: boolean;
};

/**
 * Saves the order of the whole book, from the list page (drag and drop or
 * "Monter / Descendre"). Receives the order the page showed before the move,
 * and the new one: every chapter's id, first chapter first.
 */
export async function reorderChapters(
  shownOrder: number[],
  newOrder: number[],
): Promise<ReorderState> {
  await requireRole(...EDITOR_ROLES);

  const parsed = z
    .object({ shownOrder: chapterOrderSchema, newOrder: chapterOrderSchema })
    .safeParse({ shownOrder, newOrder });
  if (!parsed.success) {
    return { error: "Cet ordre n’est pas valide. Rechargez la page." };
  }

  const isSaved = await db.transaction(async (tx) => {
    const storedOrder = await lockChapterOrder(tx);
    // Someone else may have added, deleted or moved a chapter since the page
    // was loaded: saving would then silently undo their change.
    if (!canSaveOrder({ storedOrder, ...parsed.data })) return false;
    for (const { id, sortOrder } of toSortOrders(parsed.data.newOrder)) {
      await tx.update(chapters).set({ sortOrder }).where(eq(chapters.id, id));
    }
    return true;
  });
  if (!isSaved) {
    return {
      error:
        "Quelqu’un d’autre a modifié les chapitres entre-temps : voici la liste à jour. Recommencez votre déplacement.",
      isOutdated: true,
    };
  }

  // Chapter pages show their position ("Chapitre 3 sur 8").
  revalidatePath("/chapters", "layout");
  return {};
}

/**
 * Bound to the chapter's id in its page: deleteChapter.bind(null, id).
 * Its photos go back to "no chapter" (onDelete: "set null").
 */
export async function deleteChapter(id: number): Promise<DeleteState> {
  await requireRole(...DELETER_ROLES);

  const chapterId = idSchema.parse(id);
  await db.delete(chapters).where(eq(chapters.id, chapterId));

  revalidatePath("/chapters", "layout");
  // Photos will show their chapter: revalidate them here with the gallery.
  redirect("/chapters");
}
