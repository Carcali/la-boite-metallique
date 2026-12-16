"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import { isForeignKeyViolation } from "@/db/errors";
import { places } from "@/db/schema/places";
import type { DeleteState } from "@/lib/action-state";
import { requireRole } from "@/lib/guards";
import { DELETER_ROLES, EDITOR_ROLES } from "@/lib/roles";
import { idSchema } from "@/lib/validation";

import { getPlaceUsage } from "./queries";
import { countPlaceUsage, describePlaceUsage } from "./usage";
import { placeSchema, readPlaceForm, type PlaceFormState } from "./validation";

// Every write follows the same steps (CLAUDE.md, "BREAD"):
// rights → zod validation → query → revalidatePath → redirect.

const PLACE_NOT_FOUND = "Ce lieu n’existe plus : il a peut-être été supprimé.";

export async function createPlace(
  _previousState: PlaceFormState,
  formData: FormData,
): Promise<PlaceFormState> {
  await requireRole(...EDITOR_ROLES);

  const values = readPlaceForm(formData);
  const parsed = placeSchema.safeParse(values);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const [place] = await db
    .insert(places)
    .values(parsed.data)
    .returning({ id: places.id });

  revalidatePath("/places");
  redirect(`/places/${place.id}`);
}

/** Bound to the place's id in the edit page: updatePlace.bind(null, id). */
export async function updatePlace(
  id: number,
  _previousState: PlaceFormState,
  formData: FormData,
): Promise<PlaceFormState> {
  await requireRole(...EDITOR_ROLES);

  // Bound arguments travel through the browser: they are checked like the rest.
  const placeId = idSchema.parse(id);
  const values = readPlaceForm(formData);
  const parsed = placeSchema.safeParse(values);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const updated = await db
    .update(places)
    .set(parsed.data)
    .where(eq(places.id, placeId))
    .returning({ id: places.id });
  if (updated.length === 0) {
    return { formError: PLACE_NOT_FOUND, values };
  }

  revalidatePath("/places");
  revalidatePath(`/places/${placeId}`);
  // People pages show the place's name.
  revalidatePath("/people", "layout");
  redirect(`/places/${placeId}`);
}

/**
 * Bound to the place's id in its page: deletePlace.bind(null, id).
 * Used with useActionState, which also passes the previous state: not needed here.
 */
export async function deletePlace(id: number): Promise<DeleteState> {
  await requireRole(...DELETER_ROLES);

  const placeId = idSchema.parse(id);

  // A used place is never deleted: that would silently remove it from
  // hundreds of photos (docs/PROJET.md, §3).
  const usage = await getPlaceUsage(placeId);
  if (countPlaceUsage(usage) > 0) {
    return {
      error: `Ce lieu ne peut pas être supprimé : il est utilisé par ${describePlaceUsage(usage)}.`,
    };
  }

  try {
    await db.delete(places).where(eq(places.id, placeId));
  } catch (error) {
    // Used in the meantime: the database refuses too (onDelete: "restrict").
    if (isForeignKeyViolation(error)) {
      return {
        error: "Ce lieu vient d’être utilisé : il ne peut plus être supprimé.",
      };
    }
    throw error;
  }

  revalidatePath("/places");
  redirect("/places");
}
