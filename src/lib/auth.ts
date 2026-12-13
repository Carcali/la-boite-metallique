import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import * as schema from "@/db/schema";
import { accessControl, authRoles } from "@/lib/roles";

// BETTER_AUTH_SECRET and BETTER_AUTH_URL are read from the environment.
export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
    usePlural: true,
    transaction: true,
  }),
  emailAndPassword: {
    enabled: true,
    // No public sign-up: accounts are created by the super admin (rule 8).
    disableSignUp: true,
    minPasswordLength: 12,
  },
  user: {
    additionalFields: {
      lastLoginAt: { type: "date", required: false, input: false },
    },
  },
  databaseHooks: {
    session: {
      create: {
        after: async (session) => {
          await db
            .update(schema.users)
            .set({ lastLoginAt: new Date() })
            .where(eq(schema.users.id, session.userId));
        },
      },
    },
  },
  // Applies to HTTP calls to /api/auth/* (enabled in production only).
  // Server Actions call auth.api directly and bypass it: the login action
  // has its own limiter (src/lib/session/actions.ts).
  rateLimit: {
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
    },
  },
  telemetry: { enabled: false },
  plugins: [
    admin({
      ac: accessControl,
      roles: authRoles,
      defaultRole: "viewer",
      adminRoles: ["super_admin"],
      schema: { user: { fields: { banned: "isBanned" } } },
    }),
    // Lets Server Actions set the session cookie. Must stay the last plugin.
    nextCookies(),
  ],
});
