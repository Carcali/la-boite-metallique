// Deletes the photos imported by the end-to-end tests (file names starting
// with "e2e-"), from the database and from storage. Run by global-teardown.ts.

import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const { like } = await import("drizzle-orm");
const { db } = await import("../src/db");
const { photos } = await import("../src/db/schema");
const { derivedKeys, parseOriginalKey } =
  await import("../src/lib/photos/upload");
const { deleteObjects } = await import("../src/lib/storage");

const deleted = await db
  .delete(photos)
  .where(like(photos.originalFilename, "e2e-%"))
  .returning({ frontKey: photos.frontKey });
const keys = deleted.flatMap(({ frontKey }) => {
  const parsed = parseOriginalKey(frontKey);
  if (!parsed) return [frontKey];
  const derived = derivedKeys(parsed.uuid);
  return [frontKey, derived.thumb, derived.web];
});
await deleteObjects(keys);
console.log(`${deleted.length} photo(s) de test supprimée(s).`);
process.exit(0);
