"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import { isUniqueViolation } from "@/db/errors";
import { appearances } from "@/db/schema/appearances";
import { people } from "@/db/schema/people";
import { photos } from "@/db/schema/photos";
import type { DeleteState } from "@/lib/action-state";
import { requireRole } from "@/lib/guards";
import { resolvePersonChoice } from "@/lib/people/resolve";
import { refreshPersonScores } from "@/lib/people/score";
import { refreshPhotoScore } from "@/lib/photos/score";
import { EDITOR_ROLES } from "@/lib/roles";
import { idSchema } from "@/lib/validation";

import {
  appearanceDetailsSchema,
  appearanceSchema,
  readAppearanceDetailsForm,
  readAppearanceForm,
  type AppearanceDetailsFormState,
  type AppearanceFormState,
} from "./validation";

// Who is on a photo: added, edited and removed from the photo's page by
// editors. Removing someone corrects a mistake, it deletes no record (same as
// removing a family link). The photo's and the person's scores are computed
// again in the same transaction.

const PHOTO_NOT_FOUND =
  "Cette photo n’existe plus : elle a peut-être été supprimée.";
const APPEARANCE_NOT_FOUND =
  "Cette personne n’est plus identifiée sur la photo : elle a peut-être été retirée.";
const ALREADY_IDENTIFIED = "Cette personne est déjà identifiée sur la photo.";

/**
 * A refusal, thrown inside the transaction so that it is rolled back (a new
 * person created for the photo is not kept). `field`: the field to show the
 * message under; otherwise it is shown above the form.
 */
class Refusal extends Error {
  constructor(
    message: string,
    readonly field?: "person",
  ) {
    super(message);
  }
}

/** The photo's page, the person's page, lists and their scores. */
function revalidateAppearances() {
  revalidatePath("/", "layout");
}

/** Bound in the add page: createAppearance.bind(null, photoId). */
export async function createAppearance(
  photoId: number,
  _previousState: AppearanceFormState,
  formData: FormData,
): Promise<AppearanceFormState> {
  await requireRole(...EDITOR_ROLES);

  // Bound arguments travel through the browser: they are checked like the rest.
  const id = idSchema.parse(photoId);
  const values = readAppearanceForm(formData);
  const parsed = appearanceSchema.safeParse(values);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const input = parsed.data;

  try {
    await db.transaction(async (tx) => {
      const [photo] = await tx
        .select({ id: photos.id })
        .from(photos)
        .where(eq(photos.id, id));
      if (!photo) throw new Refusal(PHOTO_NOT_FOUND);

      const personId = await resolvePersonChoice(
        tx,
        input.mode === "existing"
          ? { mode: "existing", label: input.person }
          : input,
      );
      if (personId === null) {
        throw new Refusal(
          "Aucune fiche ne porte ce nom : choisissez une personne proposée, ou créez une nouvelle fiche.",
          "person",
        );
      }
      const [existing] = await tx
        .select({ personId: appearances.personId })
        .from(appearances)
        .where(
          and(eq(appearances.photoId, id), eq(appearances.personId, personId)),
        );
      if (existing) throw new Refusal(ALREADY_IDENTIFIED, "person");

      await tx.insert(appearances).values({
        photoId: id,
        personId,
        position: input.position,
        certainty: input.certainty,
      });
      await refreshPhotoScore(tx, id);
      await refreshPersonScores(tx, [personId]);
    });
  } catch (error) {
    if (error instanceof Refusal) {
      return error.field
        ? { errors: { [error.field]: [error.message] }, values }
        : { formError: error.message, values };
    }
    // Saved meanwhile by someone else: the primary key refuses it.
    if (isUniqueViolation(error)) {
      return { errors: { person: [ALREADY_IDENTIFIED] }, values };
    }
    throw error;
  }

  revalidateAppearances();
  redirect(`/photos/${id}`);
}

/** Bound in the edit page: updateAppearance.bind(null, photoId, personId). */
export async function updateAppearance(
  photoId: number,
  personId: number,
  _previousState: AppearanceDetailsFormState,
  formData: FormData,
): Promise<AppearanceDetailsFormState> {
  await requireRole(...EDITOR_ROLES);

  const id = idSchema.parse(photoId);
  const person = idSchema.parse(personId);
  const values = readAppearanceDetailsForm(formData);
  const parsed = appearanceDetailsSchema.safeParse(values);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }

  // The certainty does not count in the scores: nothing else to compute.
  const updated = await db
    .update(appearances)
    .set(parsed.data)
    .where(and(eq(appearances.photoId, id), eq(appearances.personId, person)))
    .returning({ personId: appearances.personId });
  if (updated.length === 0) {
    return { formError: APPEARANCE_NOT_FOUND, values };
  }

  revalidateAppearances();
  redirect(`/photos/${id}`);
}

/**
 * Bound in the photo's page: deleteAppearance.bind(null, photoId, personId).
 * The record stays; if this photo was its portrait, the portrait goes too
 * (it was chosen among the photos the person is on).
 */
export async function deleteAppearance(
  photoId: number,
  personId: number,
): Promise<DeleteState> {
  await requireRole(...EDITOR_ROLES);

  const id = idSchema.parse(photoId);
  const person = idSchema.parse(personId);
  const isDeleted = await db.transaction(async (tx) => {
    const deleted = await tx
      .delete(appearances)
      .where(and(eq(appearances.photoId, id), eq(appearances.personId, person)))
      .returning({ personId: appearances.personId });
    if (deleted.length === 0) return false;
    await tx
      .update(people)
      .set({ portraitPhotoId: null })
      .where(and(eq(people.id, person), eq(people.portraitPhotoId, id)));
    await refreshPhotoScore(tx, id);
    await refreshPersonScores(tx, [person]);
    return true;
  });
  if (!isDeleted) return { error: APPEARANCE_NOT_FOUND };

  revalidateAppearances();
  redirect(`/photos/${id}`);
}
