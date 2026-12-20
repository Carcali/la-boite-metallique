import { personStatus } from "@/db/schema/enums";

// Completion scores (see docs/PROJET.md, §5). Computed on every write and
// stored in the database, so lists can be sorted and filtered by score.

export type PersonStatus = (typeof personStatus.enumValues)[number];

/** Weights out of 100 for a photo. */
export const PHOTO_COMPLETION_WEIGHTS = {
  title: 10,
  date: 25,
  place: 20,
  appearances: 25,
  caption: 20,
} as const;

/** Weights out of 100 for a person. The job does not count: it is often unknown. */
export const PERSON_COMPLETION_WEIGHTS = {
  firstName: 20,
  lastName: 20,
  birthDate: 20,
  photo: 20,
  portrait: 20,
} as const;

/** A person is complete only when every criterion is met. */
export const PERSON_COMPLETE_SCORE = 100;

// Appearances count whatever their certainty: not everyone on a photo can be
// named for sure, and that does not make the photo any less documented.

export type PhotoCompletionInput = {
  title: string | null;
  dateStart: string | null;
  placeId: number | null;
  caption: string | null;
  /** Number of people identified on the photo. */
  appearanceCount: number;
};

export type PersonCompletionInput = {
  firstName: string | null;
  lastName: string | null;
  birthDateStart: string | null;
  portraitPhotoId: number | null;
  /** Number of photos the person appears on. */
  appearanceCount: number;
};

function isFilled(value: string | number | null): boolean {
  if (value === null) return false;
  return typeof value === "string" ? value.trim() !== "" : true;
}

export function computePhotoCompletion(photo: PhotoCompletionInput): number {
  const weights = PHOTO_COMPLETION_WEIGHTS;
  return (
    (isFilled(photo.title) ? weights.title : 0) +
    (isFilled(photo.dateStart) ? weights.date : 0) +
    (isFilled(photo.placeId) ? weights.place : 0) +
    (isFilled(photo.caption) ? weights.caption : 0) +
    (photo.appearanceCount > 0 ? weights.appearances : 0)
  );
}

export function computePersonCompletion(person: PersonCompletionInput): number {
  const weights = PERSON_COMPLETION_WEIGHTS;
  return (
    (isFilled(person.firstName) ? weights.firstName : 0) +
    (isFilled(person.lastName) ? weights.lastName : 0) +
    (isFilled(person.birthDateStart) ? weights.birthDate : 0) +
    (isFilled(person.portraitPhotoId) ? weights.portrait : 0) +
    (person.appearanceCount > 0 ? weights.photo : 0)
  );
}

/** What a photo still lacks, in French, in the weights' order. */
export function listMissingPhotoCriteria(
  photo: PhotoCompletionInput,
): string[] {
  return [
    !isFilled(photo.title) && "titre",
    !isFilled(photo.dateStart) && "date",
    !isFilled(photo.placeId) && "lieu",
    photo.appearanceCount === 0 && "au moins une personne",
    !isFilled(photo.caption) && "légende",
  ].filter((criterion): criterion is string => typeof criterion === "string");
}

/** What a person's record still lacks, in French, in the weights' order. */
export function listMissingPersonCriteria(
  person: PersonCompletionInput,
): string[] {
  return [
    !isFilled(person.firstName) && "prénom",
    !isFilled(person.lastName) && "nom",
    !isFilled(person.birthDateStart) && "date de naissance",
    person.appearanceCount === 0 && "au moins une photo",
    !isFilled(person.portraitPhotoId) && "portrait",
  ].filter((criterion): criterion is string => typeof criterion === "string");
}

export function getPersonStatus(score: number): PersonStatus {
  return score >= PERSON_COMPLETE_SCORE ? "complete" : "incomplete";
}
