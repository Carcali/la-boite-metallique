// Creates an account from the command line (there is no public sign-up).
//
//   pnpm auth:create-admin                      asks for name, email, password
//   pnpm auth:create-user --role editor         same, with another role
//   … --email a@b.fr --name "A" --password "…"  no questions asked
//   … --if-missing                              does nothing if the email exists
//
// Runs outside Next.js with tsx and the "react-server" condition, so that the
// server-only modules it imports (src/lib/auth.ts) can be loaded.

import { existsSync } from "node:fs";
import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const MIN_PASSWORD_LENGTH = 12;

const { values: options } = parseArgs({
  options: {
    role: { type: "string", default: "viewer" },
    email: { type: "string" },
    name: { type: "string" },
    password: { type: "string" },
    "if-missing": { type: "boolean", default: false },
  },
});

// Imported after loading .env.local: the database module reads DATABASE_URL.
const { auth } = await import("../src/lib/auth");
const { db } = await import("../src/db");
const { users } = await import("../src/db/schema");
const { isRole, ROLE_LABELS, ROLES } = await import("../src/lib/roles");
const { eq } = await import("drizzle-orm");

async function main(): Promise<number> {
  if (!isRole(options.role)) {
    console.error(
      `Rôle inconnu : ${options.role}. Rôles : ${ROLES.join(", ")}.`,
    );
    return 1;
  }
  const role = options.role;

  const prompt = createInterface({ input: stdin, output: stdout });
  const ask = async (question: string, value: string | undefined) =>
    (value ?? (await prompt.question(question))).trim();

  console.log(`Création d'un compte « ${ROLE_LABELS[role]} »`);
  const name = await ask("Nom affiché : ", options.name);
  const email = (await ask("Adresse e-mail : ", options.email)).toLowerCase();

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email));
  if (existing) {
    prompt.close();
    if (options["if-missing"]) {
      console.log(`Le compte ${email} existe déjà : rien à faire.`);
      return 0;
    }
    console.error(`Un compte existe déjà pour ${email}.`);
    return 1;
  }

  if (!options.password) {
    console.log("(le mot de passe s'affiche pendant la saisie)");
  }
  const password = await ask(
    `Mot de passe (${MIN_PASSWORD_LENGTH} caractères minimum) : `,
    options.password,
  );
  prompt.close();

  if (!name || !email.includes("@")) {
    console.error("Nom et adresse e-mail valides obligatoires.");
    return 1;
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    console.error(
      `Mot de passe trop court (${MIN_PASSWORD_LENGTH} caractères minimum).`,
    );
    return 1;
  }

  // Called without a session from the server, Better Auth's admin plugin
  // allows the creation; the password is hashed by Better Auth.
  await auth.api.createUser({ body: { name, email, password, role } });
  console.log(`Compte créé : ${name} <${email}>, ${ROLE_LABELS[role]}.`);
  return 0;
}

try {
  process.exitCode = await main();
} finally {
  await db.$client.end();
}
