// Photos for gallery.spec.ts, written straight to the database and storage
// (through saveImportedPhoto, like `pnpm photos:import`): importing 49 scans
// and documenting them through the pages would take minutes.
//
//   gallery-data.mts seed <suffix> <email>   prints the ids as JSON
//   gallery-data.mts remove <suffix>
//
// Everything is named after the suffix: "e2e-galerie-<suffix>-01.jpg", the
// people "… Galerie<suffix>", the place "e2e Galerie <suffix>" that groups the
// photos (a place, not a chapter: chapters.spec.ts reorders the whole book at
// the same time). Photos left by an interrupted run are deleted by
// cleanup-photos.mts ("e2e-" names).

import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const { eq, inArray, like } = await import("drizzle-orm");
const { db } = await import("../src/db");
const { appearances, people, photos, places, users } =
  await import("../src/db/schema");
const { toFuzzyDateRange } = await import("../src/lib/dates");
const { saveImportedPhoto } = await import("../src/lib/photos/import");
const { refreshPhotoScore } = await import("../src/lib/photos/score");
const { buildOriginalKey, listScanFileKeys } =
  await import("../src/lib/photos/upload");
const { refreshPersonScores } = await import("../src/lib/people/score");
const { deleteObjects, writeObject } = await import("../src/lib/storage");
const { createTestJpeg } = await import("../src/testing/images");

/** One more than a gallery page (48): the last photo is on page 2. */
const PHOTO_COUNT = 49;

/** A few shapes, so that the rows are justified for real. */
const SIZES = [
  { width: 600, height: 400 },
  { width: 400, height: 600 },
  { width: 500, height: 500 },
];

const [command, suffix, email] = process.argv.slice(2);
if (!suffix || (command === "seed" && !email)) {
  console.error(
    "Usage : gallery-data.mts seed <suffix> <email> | remove <suffix>",
  );
  process.exit(1);
}
const lastName = `Galerie${suffix}`;
const placeName = `e2e Galerie ${suffix}`;
const filenamePrefix = `e2e-galerie-${suffix}-`;

async function seed() {
  const [account] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email));
  if (!account) throw new Error(`No account for ${email}`);

  const [place] = await db
    .insert(places)
    .values({ name: placeName })
    .returning({ id: places.id });
  const [jeanne, pierre] = await db
    .insert(people)
    .values([
      { firstName: "Jeanne", lastName, sex: "female" },
      { firstName: "Pierre", lastName, sex: "male" },
    ])
    .returning({ id: people.id });

  // Imported 8 at a time: thumbnails are made on import.
  const photoIds: number[] = [];
  for (let start = 0; start < PHOTO_COUNT; start += 8) {
    const batch = Array.from(
      { length: Math.min(8, PHOTO_COUNT - start) },
      (_, offset) => start + offset,
    );
    const ids = await Promise.all(
      batch.map(async (index) => {
        const original = await createTestJpeg(SIZES[index % SIZES.length]);
        const key = buildOriginalKey("image/jpeg", crypto.randomUUID());
        await writeObject(key, original, "image/jpeg");
        const number = String(index + 1).padStart(2, "0");
        const { id } = await saveImportedPhoto({
          key,
          originalFilename: `${filenamePrefix}${number}.jpg`,
          createdBy: account.id,
          original,
        });
        return id;
      }),
    );
    photoIds.push(...ids);
  }
  const [wedding, circa, undated, ...others] = photoIds;

  const year = (value: number) =>
    toFuzzyDateRange({ precision: "year", year: value });
  const toColumns = (range: ReturnType<typeof toFuzzyDateRange>) => ({
    dateStart: range.start,
    dateEnd: range.end,
    datePrecision: range.precision,
  });

  await db.transaction(async (tx) => {
    await tx
      .update(photos)
      .set({
        placeId: place.id,
        // Imported long ago: in the "latest imported" order, they never take
        // the first page from the scans imported by photos.spec.ts.
        createdAt: new Date("2000-01-01T00:00:00Z"),
      })
      .where(inArray(photos.id, photoIds));
    // 1958: Jeanne and Pierre. Vers 1950 (1948–1952): Jeanne. No date: Jeanne.
    await tx
      .update(photos)
      .set({ title: `Noces ${suffix}`, ...toColumns(year(1958)) })
      .where(eq(photos.id, wedding));
    await tx
      .update(photos)
      .set({
        title: `Vacances ${suffix}`,
        ...toColumns(toFuzzyDateRange({ precision: "circa", year: 1950 })),
      })
      .where(eq(photos.id, circa));
    await tx
      .update(photos)
      .set({ title: `Sans date ${suffix}` })
      .where(eq(photos.id, undated));
    // The others: 1970, nobody. In date order, the undated photo comes last.
    await tx
      .update(photos)
      .set(toColumns(year(1970)))
      .where(inArray(photos.id, others));
    await tx.insert(appearances).values([
      { photoId: wedding, personId: jeanne.id, certainty: "certain" },
      { photoId: wedding, personId: pierre.id, certainty: "certain" },
      { photoId: circa, personId: jeanne.id, certainty: "probable" },
      { photoId: undated, personId: jeanne.id, certainty: "unconfirmed" },
    ]);
    for (const id of photoIds) await refreshPhotoScore(tx, id);
    await refreshPersonScores(tx, [jeanne.id, pierre.id]);
  });

  console.log(
    JSON.stringify({
      placeId: place.id,
      jeanneId: jeanne.id,
      pierreId: pierre.id,
    }),
  );
}

async function remove() {
  const deleted = await db
    .delete(photos)
    .where(like(photos.originalFilename, `${filenamePrefix}%`))
    .returning({ frontKey: photos.frontKey, backKey: photos.backKey });
  await deleteObjects(
    listScanFileKeys(deleted.flatMap((row) => [row.frontKey, row.backKey])),
  );
  await db.delete(people).where(eq(people.lastName, lastName));
  await db.delete(places).where(eq(places.name, placeName));
}

if (command === "seed") await seed();
else if (command === "remove") await remove();
else {
  console.error(`Unknown command: ${command}`);
  process.exit(1);
}
process.exit(0);
