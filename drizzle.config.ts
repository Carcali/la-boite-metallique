import { existsSync } from "node:fs";

import { defineConfig } from "drizzle-kit";

// drizzle-kit runs outside Next.js, so it does not read .env.local by itself.
if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  // Must match the casing option in src/db/index.ts.
  casing: "snake_case",
  // Only db:migrate and db:studio connect; db:generate works without a database.
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
