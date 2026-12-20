// Imports every scan of a folder (subfolders included), the same way as the
// import page: same checks, same thumbnails, same storage keys.
//
//   pnpm photos:import "D:\Photos\scans" --email julien@example.fr
//   … --dry-run      lists what would be imported, without importing
//
// --email: the account the photos are credited to (created_by).
// Can be run again: a scan whose file name is already in the database is
// skipped. Two scans with the same name in different subfolders are flagged,
// and only the first one is imported: rename the other one.

import { existsSync } from "node:fs";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    email: { type: "string" },
    "dry-run": { type: "boolean", default: false },
  },
});

// Imported after loading .env.local: these modules read the environment.
const { eq } = await import("drizzle-orm");
const { db } = await import("../src/db");
const { users } = await import("../src/db/schema");
const { PhotoImportError, saveImportedPhoto } =
  await import("../src/lib/photos/import");
const { listImportedFilenames } = await import("../src/lib/photos/queries");
const {
  buildOriginalKey,
  formatFileSize,
  MAX_UPLOAD_BYTES,
  tooLargeMessage,
  typeFromFilename,
} = await import("../src/lib/photos/upload");
const { deleteObjects, writeObject } = await import("../src/lib/storage");

type Outcome = "imported" | "skipped" | "failed";

async function main(): Promise<number> {
  const folder = positionals[0];
  if (!folder || !options.email) {
    console.error(
      'Usage : pnpm photos:import "<dossier>" --email <compte> [--dry-run]',
    );
    return 1;
  }
  if (!existsSync(folder) || !(await stat(folder)).isDirectory()) {
    console.error(`Dossier introuvable : ${folder}`);
    return 1;
  }

  const [account] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, options.email.toLowerCase()));
  if (!account) {
    console.error(`Aucun compte pour ${options.email}.`);
    return 1;
  }

  // Every JPEG and PDF of the folder and its subfolders, in a stable order.
  const entries = (await readdir(folder, { recursive: true }))
    .filter((relativePath) => typeFromFilename(relativePath) !== null)
    .sort((a, b) => a.localeCompare(b, "fr"));
  console.log(
    `${entries.length} scan(s) JPEG ou PDF trouvé(s) dans ${folder}.`,
  );

  const alreadyImported = await listImportedFilenames(
    entries.map((relativePath) => path.basename(relativePath)),
  );
  const seen = new Map<string, string>();
  const counts: Record<Outcome, number> = {
    imported: 0,
    skipped: 0,
    failed: 0,
  };
  const report = (index: number, outcome: Outcome, name: string, note = "") => {
    counts[outcome]++;
    const marks = { imported: "✓", skipped: "–", failed: "✗" };
    console.log(
      `[${index + 1}/${entries.length}] ${marks[outcome]} ${name}${note ? ` : ${note}` : ""}`,
    );
  };

  for (const [index, relativePath] of entries.entries()) {
    const filename = path.basename(relativePath);
    const type = typeFromFilename(filename)!;

    const firstPath = seen.get(filename);
    if (firstPath) {
      report(
        index,
        "failed",
        relativePath,
        `même nom que ${firstPath}, à renommer`,
      );
      continue;
    }
    seen.set(filename, relativePath);
    if (alreadyImported.has(filename)) {
      report(index, "skipped", relativePath, "déjà importé");
      continue;
    }

    const filePath = path.join(folder, relativePath);
    const { size } = await stat(filePath);
    if (size > MAX_UPLOAD_BYTES) {
      report(index, "failed", relativePath, tooLargeMessage(size));
      continue;
    }
    if (options["dry-run"]) {
      report(
        index,
        "imported",
        relativePath,
        `à importer (${formatFileSize(size)})`,
      );
      continue;
    }

    const original = await readFile(filePath);
    const key = buildOriginalKey(type, crypto.randomUUID());
    try {
      await writeObject(key, original, type);
      await saveImportedPhoto({
        key,
        originalFilename: filename,
        createdBy: account.id,
        original,
      });
      report(index, "imported", relativePath);
    } catch (error) {
      if (!(error instanceof PhotoImportError)) {
        // Unexpected (storage or database down): stop, rather than fail every file.
        await deleteObjects([key]).catch(() => {});
        throw error;
      }
      report(index, "failed", relativePath, error.message);
    }
  }

  const verb = options["dry-run"] ? "à importer" : "importé(s)";
  console.log(
    `\n${counts.imported} ${verb}, ${counts.skipped} déjà présent(s), ${counts.failed} refusé(s).`,
  );
  return counts.failed > 0 ? 1 : 0;
}

// exit(): the database and storage clients keep idle connections open.
process.exit(await main());
