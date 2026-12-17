"use server";

import { and, eq, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db, type Transaction } from "@/db";
import { isUniqueViolation } from "@/db/errors";
import { people } from "@/db/schema/people";
import { relationships } from "@/db/schema/relationships";
import type { DeleteState } from "@/lib/action-state";
import { computePersonCompletion, getPersonStatus } from "@/lib/completion";
import { readFuzzyDateForm } from "@/lib/dates";
import { requireRole } from "@/lib/guards";
import { findPersonOption } from "@/lib/people/options";
import { listPersonOptions } from "@/lib/people/queries";
import { EDITOR_ROLES } from "@/lib/roles";
import { idSchema } from "@/lib/validation";

import {
  countParents,
  getBirthRanges,
  listAncestorIds,
  listLinksBetween,
} from "./queries";
import { checkRelationship, toRelationshipPair } from "./rules";
import {
  readRelationshipForm,
  relationshipSchema,
  relativeKindSchema,
  unionDateSchema,
  type RelationshipFormState,
  type RelationshipInput,
  type RelativeKind,
  type UnionDateFormState,
} from "./validation";

// Family links are added, edited and removed from a person's page. Same steps
// as every write: rights → zod validation → query → revalidatePath → redirect.
// Removing a link is allowed to editors too: it corrects a mistake, it does
// not delete a record (decision of 2026-12-17, docs/PROJET.md).

const PERSON_NOT_FOUND =
  "Cette fiche n’existe plus : elle a peut-être été supprimée.";
const LINK_NOT_FOUND = "Ce lien n’existe plus : il a peut-être été retiré.";

/**
 * A broken rule, thrown inside the transaction so that it is rolled back (a
 * new person created for the link is not kept). `field`: the field to show
 * the message under; otherwise it is shown above the form.
 */
class RuleViolation extends Error {
  constructor(
    message: string,
    readonly field?: "relative",
  ) {
    super(message);
  }
}

/** Every person page shows family: siblings and parents change too. */
function revalidateFamily() {
  revalidatePath("/people", "layout");
}

/** Finds the chosen person, or creates the new one (first name, name, sex). */
async function resolveRelative(
  tx: Transaction,
  input: RelationshipInput,
): Promise<number> {
  if (input.mode === "existing") {
    const option = findPersonOption(
      await listPersonOptions(tx),
      input.relative,
    );
    if (!option) {
      throw new RuleViolation(
        "Aucune fiche ne porte ce nom : choisissez une personne proposée, ou créez une nouvelle fiche.",
        "relative",
      );
    }
    return option.id;
  }

  const completionScore = computePersonCompletion({
    firstName: input.firstName,
    lastName: input.lastName,
    birthDateStart: null,
    portraitPhotoId: null,
    appearanceCount: 0,
  });
  const [person] = await tx
    .insert(people)
    .values({
      firstName: input.firstName,
      lastName: input.lastName,
      sex: input.sex,
      completionScore,
      status: getPersonStatus(completionScore),
    })
    .returning({ id: people.id });
  return person.id;
}

/**
 * Bound in the add page: createRelationship.bind(null, personId, kind).
 * Adds a parent, a child or a union to the person.
 */
export async function createRelationship(
  personId: number,
  kind: RelativeKind,
  _previousState: RelationshipFormState,
  formData: FormData,
): Promise<RelationshipFormState> {
  await requireRole(...EDITOR_ROLES);

  // Bound arguments travel through the browser: they are checked like the rest.
  const id = idSchema.parse(personId);
  const relativeKind = relativeKindSchema.parse(kind);
  const values = readRelationshipForm(formData);
  const parsed = relationshipSchema.safeParse(values);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const input = parsed.data;

  try {
    await db.transaction(async (tx) => {
      const [person] = await tx
        .select({ id: people.id })
        .from(people)
        .where(eq(people.id, id));
      if (!person) throw new RuleViolation(PERSON_NOT_FOUND);

      const relativeId = await resolveRelative(tx, input);
      const pair = toRelationshipPair(relativeKind, id, relativeId);
      const isParentLink = pair.type === "parent_of";
      const [linksBetween, childParentCount, parentAncestorIds, births] =
        await Promise.all([
          listLinksBetween(tx, pair.personAId, pair.personBId),
          isParentLink ? countParents(tx, pair.personBId) : 0,
          isParentLink ? listAncestorIds(tx, pair.personAId) : [],
          getBirthRanges(tx, [pair.personAId, pair.personBId]),
        ]);
      const violation = checkRelationship({
        pair,
        linksBetween,
        childParentCount,
        parentAncestorIds,
        parentBirth: births.get(pair.personAId) ?? null,
        childBirth: births.get(pair.personBId) ?? null,
      });
      if (violation) throw new RuleViolation(violation);

      // The date only means something for a union.
      const date = pair.type === "union" ? input.date : null;
      await tx.insert(relationships).values({
        ...pair,
        dateStart: date?.start ?? null,
        dateEnd: date?.end ?? null,
        datePrecision: date?.precision ?? null,
      });
    });
  } catch (error) {
    if (error instanceof RuleViolation) {
      return error.field
        ? { errors: { [error.field]: [error.message] }, values }
        : { formError: error.message, values };
    }
    // Saved meanwhile by someone else: the unique constraint refuses it.
    if (isUniqueViolation(error)) {
      return { formError: "Ce lien existe déjà.", values };
    }
    throw error;
  }

  revalidateFamily();
  redirect(`/people/${id}`);
}

/** Bound in the edit page: updateUnionDate.bind(null, personId, relationshipId). */
export async function updateUnionDate(
  personId: number,
  relationshipId: number,
  _previousState: UnionDateFormState,
  formData: FormData,
): Promise<UnionDateFormState> {
  await requireRole(...EDITOR_ROLES);

  const id = idSchema.parse(personId);
  const linkId = idSchema.parse(relationshipId);
  const values = { date: readFuzzyDateForm(formData, "date") };
  const parsed = unionDateSchema.safeParse(values);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const { date } = parsed.data;
  const updated = await db
    .update(relationships)
    .set({
      dateStart: date?.start ?? null,
      dateEnd: date?.end ?? null,
      datePrecision: date?.precision ?? null,
    })
    .where(
      and(
        eq(relationships.id, linkId),
        eq(relationships.type, "union"),
        or(eq(relationships.personAId, id), eq(relationships.personBId, id)),
      ),
    )
    .returning({ id: relationships.id });
  if (updated.length === 0) {
    return { formError: LINK_NOT_FOUND, values };
  }

  revalidateFamily();
  redirect(`/people/${id}`);
}

/**
 * Bound in the person's page: deleteRelationship.bind(null, personId, id).
 * Removes the link only: both people stay.
 */
export async function deleteRelationship(
  personId: number,
  relationshipId: number,
): Promise<DeleteState> {
  await requireRole(...EDITOR_ROLES);

  const id = idSchema.parse(personId);
  const linkId = idSchema.parse(relationshipId);
  const deleted = await db
    .delete(relationships)
    .where(
      and(
        eq(relationships.id, linkId),
        or(eq(relationships.personAId, id), eq(relationships.personBId, id)),
      ),
    )
    .returning({ id: relationships.id });
  if (deleted.length === 0) {
    return { error: LINK_NOT_FOUND };
  }

  revalidateFamily();
  redirect(`/people/${id}`);
}
