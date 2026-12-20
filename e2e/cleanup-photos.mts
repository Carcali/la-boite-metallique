// Deletes the photos imported by the end-to-end tests (file names starting
// with "e2e-"), from the database and from storage, back scans included.
// Run by global-setup.ts (leftovers of an interrupted run) and global-teardown.ts.

import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const { like } = await import("drizzle-orm");
const { db } = await import("../src/db");
const { photos } = await import("../src/db/schema");
const { listScanFileKeys } = await import("../src/lib/photos/upload");
const { deleteObjects } = await import("../src/lib/storage");

const deleted = await db
  .delete(photos)
  .where(like(photos.originalFilename, "e2e-%"))
  .returning({ frontKey: photos.frontKey, backKey: photos.backKey });
await deleteObjects(
  listScanFileKeys(
    deleted.flatMap(({ frontKey, backKey }) => [frontKey, backKey]),
  ),
);
console.log(`${deleted.length} photo(s) de test supprimée(s).`);
process.exit(0);
