import "server-only";

import { count, eq, inArray } from "drizzle-orm";

import type { Transaction } from "@/db";
import { appearances } from "@/db/schema/appearances";
import { people } from "@/db/schema/people";
import { computePersonCompletion, getPersonStatus } from "@/lib/completion";

/**
 * Computes again the completion score and status of these people, inside the
 * caller's transaction: after their appearances or their portrait changed.
 */
export async function refreshPersonScores(
  tx: Transaction,
  personIds: number[],
): Promise<void> {
  const ids = [...new Set(personIds)];
  if (ids.length === 0) return;

  const [rows, appearanceCounts] = await Promise.all([
    tx
      .select({
        id: people.id,
        firstName: people.firstName,
        lastName: people.lastName,
        birthDateStart: people.birthDateStart,
        portraitPhotoId: people.portraitPhotoId,
      })
      .from(people)
      .where(inArray(people.id, ids)),
    tx
      .select({ personId: appearances.personId, value: count() })
      .from(appearances)
      .where(inArray(appearances.personId, ids))
      .groupBy(appearances.personId),
  ]);
  const countOf = new Map(
    appearanceCounts.map((row) => [row.personId, row.value]),
  );

  for (const person of rows) {
    const completionScore = computePersonCompletion({
      ...person,
      appearanceCount: countOf.get(person.id) ?? 0,
    });
    await tx
      .update(people)
      .set({ completionScore, status: getPersonStatus(completionScore) })
      .where(eq(people.id, person.id));
  }
}
