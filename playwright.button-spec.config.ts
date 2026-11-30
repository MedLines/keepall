import { defineConfig, devices } from "@playwright/test";

// The button spec rendering check (e2e/button-spec.spec.ts): the production app and the Storybook static build.
// Needs `pnpm build` and `pnpm build-storybook` first; `pnpm test:buttons` runs it.
const port = process.env.KEEPALL_E2E_PORT ?? "3160";
const storybookPort = process.env.KEEPALL_STORYBOOK_PORT ?? "6040";
process.env.KEEPALL_STORYBOOK_URL ??= `http://localhost:${storybookPort}`;

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/button-spec.spec.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  // GitHub runners have 4 cores; the default (half) would leave the check at two workers. Locally the
  // default (half the threads) overloads the machine and story groups time out, so cap it.
  workers: process.env.CI ? 4 : 6,
  // A test covers every story of one component, plus a 2x screenshot per button for the ink check.
  timeout: 90_000,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: { baseURL: `http://localhost:${port}`, ...devices["Desktop Chrome"] },
  webServer: [
    { command: `pnpm exec next start --port ${port}`, url: `http://localhost:${port}`, reuseExistingServer: !process.env.CI, timeout: 120_000 },
    { command: `node e2e/serve-static.mjs storybook-static ${storybookPort}`, url: `http://localhost:${storybookPort}/index.json`, reuseExistingServer: !process.env.CI, timeout: 30_000 },
  ],
});
