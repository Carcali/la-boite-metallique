import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import sharp from "sharp";

import { createTestJpeg, createTestPdf } from "../src/testing/images";

import { FIXTURES, FIXTURES_DIR, fixturePath } from "./fixtures";
import { TEST_ACCOUNTS } from "./test-account";

// Runs once before all tests. Needs the development services (pnpm db:up).
export default async function globalSetup() {
  // Scripts run with Node directly: going through a shell would split
  // arguments containing spaces on Windows.
  const tsx = path.join("node_modules", "tsx", "dist", "cli.mjs");
  const runScript = (script: string, args: string[] = []) =>
    execFileSync(
      process.execPath,
      [tsx, "--conditions=react-server", script, ...args],
      { stdio: "inherit" },
    );

  // The test accounts (same command as `pnpm auth:create-user`).
  for (const account of Object.values(TEST_ACCOUNTS)) {
    runScript("scripts/create-user.mts", [
      "--if-missing",
      "--role",
      account.role,
      "--name",
      account.name,
      "--email",
      account.email,
      "--password",
      account.password,
    ]);
  }

  // The storage bucket and its CORS rule (same as `pnpm storage:setup`).
  runScript("scripts/setup-storage.mts");
  // Photos left by an interrupted run: the same file names would be refused.
  runScript("e2e/cleanup-photos.mts");

  // Synthetic scans to import.
  mkdirSync(FIXTURES_DIR, { recursive: true });
  const jpeg = await createTestJpeg({ width: 1200, height: 800 });
  writeFileSync(fixturePath(FIXTURES.jpeg), jpeg);
  const pdfPhoto = await createTestJpeg({ width: 400, height: 600 });
  writeFileSync(
    fixturePath(FIXTURES.pdf),
    createTestPdf(pdfPhoto, { width: 400, height: 600 }),
  );
  writeFileSync(fixturePath(FIXTURES.png), await sharp(jpeg).png().toBuffer());
  writeFileSync(fixturePath(FIXTURES.fakeJpeg), "Ceci n’est pas une photo.");
  writeFileSync(
    fixturePath(FIXTURES.record),
    await createTestJpeg({ width: 1200, height: 900 }),
  );
  writeFileSync(
    fixturePath(FIXTURES.recordBack),
    await createTestJpeg({ width: 1200, height: 900, orientation: 6 }),
  );
}
