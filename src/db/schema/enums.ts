import { pgEnum } from "drizzle-orm/pg-core";

// Shared PostgreSQL enums (see CLAUDE.md, "Base de données").

export const userRole = pgEnum("user_role", [
  "super_admin",
  "editor",
  "viewer",
]);
