import { expect, type Page } from "@playwright/test";

// Accounts used by the end-to-end tests, created in the development database
// by global-setup.ts if they do not exist yet. Development only.
export const TEST_ACCOUNTS = {
  viewer: {
    name: "Testeur E2E",
    email: "e2e@example.test",
    password: "e2e-test-password",
    role: "viewer",
  },
  admin: {
    name: "Admin E2E",
    email: "e2e-admin@example.test",
    password: "e2e-admin-password",
    role: "super_admin",
  },
} as const;

export type TestAccount = (typeof TEST_ACCOUNTS)[keyof typeof TEST_ACCOUNTS];

/** Fills in and submits the login form. */
export async function submitLogin(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe").fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
}

/** Signs in with a test account and waits for the dashboard. */
export async function signIn(page: Page, account: TestAccount) {
  await submitLogin(page, account.email, account.password);
  await expect(page).toHaveURL("/dashboard");
}
