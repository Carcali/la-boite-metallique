import { pgEnum } from "drizzle-orm/pg-core";

// Shared PostgreSQL enums (see CLAUDE.md, "Base de données").

export const userRole = pgEnum("user_role", [
  "super_admin",
  "editor",
  "viewer",
]);

// How precise a fuzzy date is (see docs/PROJET.md, §4).
export const datePrecision = pgEnum("date_precision", [
  "day",
  "month",
  "year",
  "decade",
  "circa",
]);

export const sex = pgEnum("sex", ["female", "male", "unknown"]);

export const personStatus = pgEnum("person_status", ["incomplete", "complete"]);

// How sure we are that a person is the one on a photo.
export const certainty = pgEnum("certainty", [
  "certain",
  "probable",
  "unconfirmed",
]);

export const relationshipType = pgEnum("relationship_type", [
  "parent_of",
  "union",
]);
