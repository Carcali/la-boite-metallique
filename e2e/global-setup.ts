import { execFileSync } from "node:child_process";
import path from "node:path";

import { TEST_ACCOUNT } from "./test-account";

// Runs once before all tests: makes sure the test account exists.
// Needs the development database (pnpm db:up).
export default function globalSetup() {
  // Same command as `pnpm auth:create-user`, run with Node directly: going
  // through a shell would split arguments containing spaces on Windows.
  const tsx = path.join("node_modules", "tsx", "dist", "cli.mjs");
  execFileSync(
    process.execPath,
    [
      tsx,
      "--conditions=react-server",
      "scripts/create-user.mts",
      "--if-missing",
      "--role",
      "viewer",
      "--name",
      TEST_ACCOUNT.name,
      "--email",
      TEST_ACCOUNT.email,
      "--password",
      TEST_ACCOUNT.password,
    ],
    { stdio: "inherit" },
  );
}
