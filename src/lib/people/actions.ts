"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db, type Transaction } from "@/db";
import { appearances } from "@/db/schema/appearances";
import { people } from "@/db/schema/people";
import type { DeleteState } from "@/lib/action-state";
import { computePersonCompletion, getPersonStatus } from "@/lib/completion";
import { requireRole } from "@/lib/guards";
import { refreshPhotoScore } from "@/lib/photos/score";
import { resolvePlaceIds } from "@/lib/places/resolve";
import { DELETER_ROLES, EDITOR_ROLES } from "@/lib/roles";
import { idSchema } from "@/lib/validation";

import { getPersonLinks } from "./queries";
import { refreshPersonScores } from "./score";
import {
  personSchema,
  readPersonForm,
  type PersonFormState,
  type PersonInput,
} from "./validation";

// Same steps as every write (CLAUDE.md, "BREAD"): rights → zod validation →
// query → revalidatePath → redirect. The person, any new place typed in a
// place field and the completion score are written in one transaction.

const PERSON_NOT_FOUND =
  "Cette fiche n’existe plus : elle a peut-être été supprimée.";

/** The columns written from the form, places resolved and score computed. */
async function toPersonColumns(
  tx: Transaction,
  input: PersonInput,
  existing: { portraitPhotoId: number | null; appearanceCount: number },
) {
  const [birthPlaceId, deathPlaceId] = await resolvePlaceIds(tx, [
    input.birthPlace,
    input.deathPlace,
  ]);
  const completionScore = computePersonCompletion({
    firstName: input.firstName,
    lastName: input.lastName,
    birthDateStart: input.birthDate?.start ?? null,
    portraitPhotoId: existing.portraitPhotoId,
    appearanceCount: existing.appearanceCount,
  });
  return {
    firstName: input.firstName,
    lastName: input.lastName,
    birthName: input.birthName,
    nickname: input.nickname,
    job: input.job,
    sex: input.sex,
    birthDateStart: input.birthDate?.start ?? null,
    birthDateEnd: input.birthDate?.end ?? null,
    birthDatePrecision: input.birthDate?.precision ?? null,
    birthPlaceId,
    deathDateStart: input.deathDate?.start ?? null,
    deathDateEnd: input.deathDate?.end ?? null,
    deathDatePrecision: input.deathDate?.precision ?? null,
    deathPlaceId,
    notes: input.notes,
    completionScore,
    status: getPersonStatus(completionScore),
  };
}

function revalidatePeople(personId?: number) {
  revalidatePath("/people");
  if (personId) revalidatePath(`/people/${personId}`);
  // Place pages show how many births and deaths use them, and a place may
  // have been created.
  revalidatePath("/places", "layout");
}

export async function createPerson(
  _previousState: PersonFormState,
  formData: FormData,
): Promise<PersonFormState> {
  await requireRole(...EDITOR_ROLES);

  const values = readPersonForm(formData);
  const parsed = personSchema.safeParse(values);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const id = await db.transaction(async (tx) => {
    const columns = await toPersonColumns(tx, parsed.data, {
      portraitPhotoId: null,
      appearanceCount: 0,
    });
    const [person] = await tx
      .insert(people)
      .values(columns)
      .returning({ id: people.id });
    return person.id;
  });

  revalidatePeople();
  redirect(`/people/${id}`);
}

/** Bound to the person's id in the edit page: updatePerson.bind(null, id). */
export async function updatePerson(
  id: number,
  _previousState: PersonFormState,
  formData: FormData,
): Promise<PersonFormState> {
  await requireRole(...EDITOR_ROLES);

  // Bound arguments travel through the browser: they are checked like the rest.
  const personId = idSchema.parse(id);
  const values = readPersonForm(formData);
  const parsed = personSchema.safeParse(values);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const isUpdated = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ portraitPhotoId: people.portraitPhotoId })
      .from(people)
      .where(eq(people.id, personId));
    if (!existing) return false;
    const links = await getPersonLinks(personId, tx);
    const columns = await toPersonColumns(tx, parsed.data, {
      portraitPhotoId: existing.portraitPhotoId,
      appearanceCount: links.appearances,
    });
    await tx.update(people).set(columns).where(eq(people.id, personId));
    return true;
  });
  if (!isUpdated) {
    return { formError: PERSON_NOT_FOUND, values };
  }

  // The old places may have lost a birth or a death: refresh them too.
  revalidatePeople(personId);
  redirect(`/people/${personId}`);
}

/**
 * Bound to the person's id in their page: deletePerson.bind(null, id).
 * Their appearances and family links are deleted with them (cascade): the
 * photos they were on lose an appearance, their scores are computed again.
 */
export async function deletePerson(id: number): Promise<DeleteState> {
  await requireRole(...DELETER_ROLES);

  const personId = idSchema.parse(id);
  const isDeleted = await db.transaction(async (tx) => {
    const photosOfPerson = await tx
      .select({ photoId: appearances.photoId })
      .from(appearances)
      .where(eq(appearances.personId, personId));
    const deleted = await tx
      .delete(people)
      .where(eq(people.id, personId))
      .returning({ id: people.id });
    if (deleted.length === 0) return false;
    for (const { photoId } of photosOfPerson) {
      await refreshPhotoScore(tx, photoId);
    }
    return true;
  });
  if (!isDeleted) {
    return { error: PERSON_NOT_FOUND };
  }

  revalidatePeople(personId);
  // The photos they were on: their scores and their list of people.
  revalidatePath("/", "layout");
  redirect("/people");
}

export type PortraitState = { error?: string };

/**
 * Bound in the person's page: setPortrait.bind(null, personId, photoId).
 * The portrait is chosen among the photos the person is identified on.
 */
export async function setPortrait(
  personId: number,
  photoId: number,
): Promise<PortraitState> {
  await requireRole(...EDITOR_ROLES);

  const id = idSchema.parse(personId);
  const photo = idSchema.parse(photoId);
  const isSet = await db.transaction(async (tx) => {
    const [appearance] = await tx
      .select({ personId: appearances.personId })
      .from(appearances)
      .where(and(eq(appearances.personId, id), eq(appearances.photoId, photo)));
    if (!appearance) return false;
    await tx
      .update(people)
      .set({ portraitPhotoId: photo })
      .where(eq(people.id, id));
    await refreshPersonScores(tx, [id]);
    return true;
  });
  if (!isSet) {
    return {
      error:
        "Cette personne n’est plus identifiée sur cette photo : choisissez-en une autre.",
    };
  }

  revalidatePeople(id);
  return {};
}
