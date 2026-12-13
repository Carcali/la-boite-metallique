// Account used by the end-to-end tests, created in the development database
// by global-setup.ts if it does not exist yet. Development only.
export const TEST_ACCOUNT = {
  name: "Testeur E2E",
  email: "e2e@example.test",
  password: "e2e-test-password",
} as const;
