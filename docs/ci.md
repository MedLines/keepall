# Continuous integration

`.github/workflows/ci.yml` runs on every pull request and every push to `main`. A newer push to a pull request cancels its older run.

| Job | Required on `main` | Runs | Typical time |
| --- | --- | --- | --- |
| CI checks | Yes | `pnpm lint`, `pnpm check:extension`, `pnpm typecheck`, `pnpm test`, and typecheck and tests for `@keepall/relay` and `@keepall/mcp` | about 5 min |
| Button spec | Yes | After CI checks: `pnpm build`, `pnpm build-storybook`, then `pnpm test:buttons` (rendered button sizes and ink across every story and the main routes) | about 3.5 min |
| E2E smoke | No | Alongside CI checks: `pnpm build`, then `pnpm test:e2e:smoke` | about 6.5 min (4 min of it is `playwright install-deps`; the tests take about 1 min) |

Branch protection also requires the Vercel deployment. It names the jobs "CI checks" and "Button spec", so renaming either one blocks every merge until the protection rule is updated too.

## CI checks

- **Extension build.** The extension ships files generated from `src/`: `extension/drawer-styles.js`, `extension/note-preview.js` and `extension/THIRD_PARTY_NOTICES.txt`. `pnpm check:extension` rebuilds them in memory and fails when the committed copies differ. To fix it, run `pnpm build:extension` and commit the result.
- The rest is lint, types and unit tests, the same commands you run locally.

### Unit tests locally

`pnpm test` reads `CI`. On CI it keeps Vitest's defaults (3 workers on the 4-CPU runner, a 5 s test limit and a 10 s hook limit) and the project's 3 s `findBy`/`waitFor` limit, so a test that turns slow fails there. Locally it runs on half the CPUs and allows 15 s per test and hook and 6 s per wait, because the machine is shared: with 31 workers on 32 CPUs, 24 busy processes alongside made about 100 tests time out. The local limits come from the slowest test (7.4 s) and wait (2.4 s) measured at a load average of about 50. Add `CI=1` to run with CI's settings.

## E2E smoke

The smoke set is every Playwright test tagged `@smoke` (`test("…", { tag: "@smoke" }, …)`), run by `playwright.smoke.config.ts` in Chromium against a production build. It covers each critical path once:

| Path | Tests |
| --- | --- |
| Library loads, card menus | `home`, `library-cards` (card actions, one open menu at a time, list menus) |
| Capture and save | `capture` (note and link with Alt+K survive a reload) |
| Extension bridge | `extension-capture` (save and edit through the hidden bridge; save notification and Undo) |
| Library search | `library-cards` (grid search highlights matches in notes and preview fields; Back from the item keeps the search) |
| Item pages | `library-cards` (note page, link with a personal note), `pdf-documents` (PDF import, search, render, download) |
| Trash and Undo | `trash` (card deletion with Undo and restore; detail deletion and a stale item URL) |
| Settings | `settings` (tab content; recovery and bulk import links) |
| Tab titles | `page-titles` (library views, item pages, Settings tabs, Review, a translated title) |
| Website | `website-preparation` (titles and share images, content links, Contact validation, information links) |
| Design site | `design-site` (`/design` and its pages) |

On CI a failed test is retried once. When the job fails it uploads `e2e-smoke-report`: the HTML report and the trace of the first failed attempt.

The full suite (`pnpm test:e2e`) does not run in CI. Run it before changes that touch many screens.

### Run the smoke set locally

```sh
pnpm build
pnpm test:e2e:smoke
```

It serves the build with `next start` on port 3180; set `KEEPALL_E2E_PORT` to use another. Add `CI=1` to match CI: four workers, one retry, and a fresh server. Open the report with `pnpm exec playwright show-report`.

### Adding a test to the smoke set

Tag a test only when it covers a critical path the set misses, passes repeatedly under `CI=1`, and takes a few seconds. Leave out tests that time animation or painting (for example "large grids stay painted when card menus open"). Those belong in the full suite.
