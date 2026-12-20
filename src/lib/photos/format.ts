// Texts shown about a photo. Pure functions, tested with Vitest.

/** The photo's title, or the scanned file's name until a title is given. */
export function getPhotoLabel(photo: {
  title: string | null;
  originalFilename: string;
}): string {
  return photo.title ?? photo.originalFilename;
}

const addedOnFormat = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "long",
  // The family lives in France: the day does not depend on the server's zone.
  timeZone: "Europe/Paris",
});

/** "Ajoutée par Julien le 20 décembre 2026". */
export function formatAddedBy(name: string, createdAt: Date): string {
  return `Ajoutée par ${name} le ${addedOnFormat.format(createdAt)}`;
}

/** "Jeanne", "Jeanne et Pierre", "Jeanne, Pierre et Paul". */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} et ${names.at(-1)}`;
}

/**
 * What deleting a photo also does, said in the confirmation dialog: its
 * appearances go (the records stay), and records whose portrait it was lose it.
 */
export function describePhotoDeletion({
  appearanceCount,
  portraitOf,
}: {
  appearanceCount: number;
  /** Names of the people whose portrait the photo is. */
  portraitOf: string[];
}): string {
  const sentences = [
    "La photo et ses fichiers (recto, verso, miniatures) seront définitivement supprimés.",
  ];
  if (appearanceCount === 1) {
    sentences.push(
      "La personne identifiée sera retirée de la photo ; sa fiche est conservée.",
    );
  } else if (appearanceCount > 1) {
    sentences.push(
      `Les ${appearanceCount} personnes identifiées seront retirées de la photo ; leurs fiches sont conservées.`,
    );
  }
  if (portraitOf.length === 1) {
    sentences.push(`La fiche de ${portraitOf[0]} perd son portrait.`);
  } else if (portraitOf.length > 1) {
    sentences.push(
      `Les fiches de ${joinNames(portraitOf)} perdent leur portrait.`,
    );
  }
  return sentences.join(" ");
}

/**
 * Size of an image shrunk to fit a square of `max` pixels, never enlarged:
 * the derived images' size (sharp's fit "inside"), computed from the original's.
 */
export function fitWithin(
  width: number,
  height: number,
  max: number,
): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}
