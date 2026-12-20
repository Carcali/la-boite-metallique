import { execFileSync } from "node:child_process";
import path from "node:path";

// Runs once after all tests: deletes the photos they imported.
export default function globalTeardown() {
  const tsx = path.join("node_modules", "tsx", "dist", "cli.mjs");
  execFileSync(
    process.execPath,
    [tsx, "--conditions=react-server", "e2e/cleanup-photos.mts"],
    { stdio: "inherit" },
  );
}
