"use server";

import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { requireUser } from "@/lib/guards";
import { createRateLimiter } from "@/lib/rate-limit";

import { loginSchema, type LoginState } from "./validation";

// Failed attempts per minute: 5 per email (guessing one password), 20 per IP
// address (trying many accounts; looser, as a household shares one address).
const emailLimiter = createRateLimiter({ maxFailures: 5, windowMs: 60_000 });
const ipLimiter = createRateLimiter({ maxFailures: 20, windowMs: 60_000 });

const WRONG_CREDENTIALS = "Adresse e-mail ou mot de passe incorrect.";
const TOO_MANY_ATTEMPTS =
  "Trop de tentatives de connexion. Réessayez dans une minute.";
const ACCOUNT_DISABLED = "Ce compte est désactivé.";

/**
 * The only public Server Action (CLAUDE.md, exception to rule 1): the user is
 * not signed in yet. It is protected by validation and rate limiting.
 */
export async function login(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const parsed = loginSchema.safeParse({
    email,
    password: formData.get("password") ?? "",
  });
  if (!parsed.success) {
    return {
      errors: z.flattenError(parsed.error).fieldErrors,
      values: { email },
    };
  }

  const requestHeaders = await headers();
  // Set by the reverse proxy in production; absent in development.
  const ip =
    requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const limits = [
    { limiter: emailLimiter, key: parsed.data.email },
    { limiter: ipLimiter, key: ip },
  ];
  if (limits.some(({ limiter, key }) => limiter.retryAfter(key) > 0)) {
    return { formError: TOO_MANY_ATTEMPTS, values: { email } };
  }

  try {
    await auth.api.signInEmail({
      body: parsed.data,
      headers: requestHeaders,
    });
  } catch (error) {
    if (!isAPIError(error)) throw error;
    limits.forEach(({ limiter, key }) => limiter.recordFailure(key));
    const isBanned = error.body?.code === "BANNED_USER";
    return {
      formError: isBanned ? ACCOUNT_DISABLED : WRONG_CREDENTIALS,
      values: { email },
    };
  }

  emailLimiter.reset(parsed.data.email);
  redirect("/dashboard");
}

export async function logout(): Promise<void> {
  await requireUser();
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}
