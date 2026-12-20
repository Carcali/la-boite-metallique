import "server-only";

import { count, eq } from "drizzle-orm";

import type { Transaction } from "@/db";
import { appearances } from "@/db/schema/appearances";
import { photos } from "@/db/schema/photos";
import { computePhotoCompletion } from "@/lib/completion";

/**
 * Computes again a photo's completion score, inside the caller's transaction:
 * after someone was identified on it or removed from it.
 */
export async function refreshPhotoScore(
  tx: Transaction,
  photoId: number,
): Promise<void> {
  const [[photo], [appearanceCount]] = await Promise.all([
    tx
      .select({
        title: photos.title,
        dateStart: photos.dateStart,
        placeId: photos.placeId,
        caption: photos.caption,
      })
      .from(photos)
      .where(eq(photos.id, photoId)),
    tx
      .select({ value: count() })
      .from(appearances)
      .where(eq(appearances.photoId, photoId)),
  ]);
  if (!photo) return;

  await tx
    .update(photos)
    .set({
      completionScore: computePhotoCompletion({
        ...photo,
        appearanceCount: appearanceCount.value,
      }),
    })
    .where(eq(photos.id, photoId));
}
