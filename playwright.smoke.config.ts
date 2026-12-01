import { defineConfig, devices } from "@playwright/test";

// The E2E smoke set: the tests tagged @smoke across e2e/, one per critical path, in Chromium against a production
// build. Needs `pnpm build` first; `pnpm test:e2e:smoke` runs it. The full suite stays on playwright.config.ts.
// Specs that start their own browser (extension-capture) read KEEPALL_E2E_PORT, so the config sets it for them.
process.env.KEEPALL_E2E_PORT ??= "3180";
const origin = `http://localhost:${process.env.KEEPALL_E2E_PORT}`;

export default defineConfig({
  testDir: "./e2e",
  testIgnore: ["**/pwa-update.spec.ts", "**/button-spec.spec.ts"],
  grep: /@smoke/,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // GitHub runners have 4 cores. Locally the default (half the threads) is plenty.
  workers: process.env.CI ? 4 : undefined,
  reporter: process.env.CI ? [["list"], ["github"], ["html", { open: "never" }]] : [["list"], ["html", { open: "never" }]],
  use: { baseURL: origin, trace: "retain-on-first-failure", ...devices["Desktop Chrome"] },
  webServer: {
    command: `pnpm exec next start --port ${process.env.KEEPALL_E2E_PORT}`,
    url: origin,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
