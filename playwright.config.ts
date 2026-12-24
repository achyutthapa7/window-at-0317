import { defineConfig, devices } from "@playwright/test";

/** Local e2e only; never a real secret. */
export const E2E_CRON_SECRET = "e2e-cron-secret-not-for-production";

const port = Number(process.env.PORT ?? 3100);
const baseURL = `http://localhost:${port}`;
const databaseUrl =
  process.env.E2E_DATABASE_URL ?? "postgres://w0317:w0317@localhost:54317/w0317_e2e";

/**
 * E2E tests run against a production build (`next build && next start`), so they
 * exercise real rendering and caching behaviour. Set PW_REUSE_SERVER=1 to reuse a
 * server you started yourself.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: true,
  // Server actions + DB on the slowest engine (WebKit) under parallel load; see CHECKPOINT CP20.
  expect: { timeout: 10_000 },
  // The suite grew to ~180 tests in CP31; multi-step WebKit flows exceeded 30 s under load.
  timeout: 60_000,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  // Non-scene flows run in "simple view" (static poster): the live WebGL scene in every
  // parallel test starves the CPU. Scene specs opt back in with an empty storageState (see stage.spec.ts).
  use: {
    baseURL,
    trace: "retain-on-failure",
    storageState: {
      cookies: [],
      origins: [{ origin: baseURL, localStorage: [{ name: "w0317.simple", value: "1" }] }],
    },
  },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"] } },
    { name: "mobile-webkit", use: { ...devices["iPhone 15"] } },
  ],
  webServer: {
    command: `npm run build && npm run start -- --port ${port}`,
    url: baseURL,
    reuseExistingServer: Boolean(process.env.PW_REUSE_SERVER),
    env: {
      DATABASE_URL: databaseUrl,
      ENABLE_LAB: "1",
      NEXT_PUBLIC_SITE_URL: baseURL,
      CRON_SECRET: E2E_CRON_SECRET,
    },
    timeout: 240_000,
  },
});
