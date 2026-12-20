import "server-only";

import type { Transaction } from "@/db";
import { people } from "@/db/schema/people";
import { computePersonCompletion, getPersonStatus } from "@/lib/completion";

import { findPersonOption } from "./options";
import { listPersonOptions } from "./queries";
import type { Sex } from "./validation";

/**
 * A person chosen in a form (a relative, someone on a photo): an existing
 * record, by the label picked among the suggestions, or a new record created
 * with a first name, a name and a sex, to be completed on its own page.
 */
export type PersonChoice =
  | { mode: "existing"; label: string }
  | { mode: "new"; firstName: string; lastName: string | null; sex: Sex };

/**
 * The chosen person's id, inside the caller's transaction (a new record is
 * rolled back with the rest if a later rule refuses). Null when the label
 * matches no record: the caller says so under the field.
 */
export async function resolvePersonChoice(
  tx: Transaction,
  choice: PersonChoice,
): Promise<number | null> {
  if (choice.mode === "existing") {
    const option = findPersonOption(await listPersonOptions(tx), choice.label);
    return option?.id ?? null;
  }

  const completionScore = computePersonCompletion({
    firstName: choice.firstName,
    lastName: choice.lastName,
    birthDateStart: null,
    portraitPhotoId: null,
    appearanceCount: 0,
  });
  const [person] = await tx
    .insert(people)
    .values({
      firstName: choice.firstName,
      lastName: choice.lastName,
      sex: choice.sex,
      completionScore,
      status: getPersonStatus(completionScore),
    })
    .returning({ id: people.id });
  return person.id;
}
