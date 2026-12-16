import "server-only";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set (see .env.example).");
}

// In development, Next.js re-runs this module on every code change. Keeping the
// client on globalThis reuses one connection pool instead of opening a new one
// each time, which would end up exhausting PostgreSQL's connection limit.
const globalForDb = globalThis as unknown as {
  sqlClient?: ReturnType<typeof postgres>;
};

const sqlClient = globalForDb.sqlClient ?? postgres(databaseUrl);
if (process.env.NODE_ENV !== "production") {
  globalForDb.sqlClient = sqlClient;
}

// casing: TypeScript properties in camelCase (dateStart) map to snake_case
// columns (date_start) without repeating each column name.
export const db = drizzle(sqlClient, { schema, casing: "snake_case" });

/** The `tx` of db.transaction(async (tx) => …), to pass to helper functions. */
export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
