import { execFileSync } from "node:child_process";
import path from "node:path";

import { TEST_ACCOUNTS } from "./test-account";

// Runs once before all tests: makes sure the test accounts exist.
// Needs the development database (pnpm db:up).
export default function globalSetup() {
  // Same command as `pnpm auth:create-user`, run with Node directly: going
  // through a shell would split arguments containing spaces on Windows.
  const tsx = path.join("node_modules", "tsx", "dist", "cli.mjs");
  for (const account of Object.values(TEST_ACCOUNTS)) {
    execFileSync(
      process.execPath,
      [
        tsx,
        "--conditions=react-server",
        "scripts/create-user.mts",
        "--if-missing",
        "--role",
        account.role,
        "--name",
        account.name,
        "--email",
        account.email,
        "--password",
        account.password,
      ],
      { stdio: "inherit" },
    );
  }
}
