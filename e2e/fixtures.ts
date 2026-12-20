import path from "node:path";

// Synthetic scans written by global-setup.ts (never real photos), in a folder
// ignored by git. Their names start with "e2e-": cleanup-photos.mts deletes
// the photos imported from them once the tests are over.
export const FIXTURES_DIR = path.join("e2e", ".fixtures");

export const FIXTURES = {
  jpeg: "e2e-scan.jpg",
  pdf: "e2e-scan.pdf",
  /** Refused by the page: PNG is not accepted. */
  png: "e2e-scan.png",
  /** Refused by the server: named .jpg, but it is text. */
  fakeJpeg: "e2e-faux.jpg",
  /** The photo documented by photo-record.spec.ts, and its back. */
  record: "e2e-fiche.jpg",
  recordBack: "e2e-fiche-verso.jpg",
} as const;

export function fixturePath(name: string): string {
  return path.join(FIXTURES_DIR, name);
}
