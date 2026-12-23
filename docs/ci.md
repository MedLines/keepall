# Continuous integration

| Workflow | Runs | Blocks a merge |
| --- | --- | --- |
| `ci.yml` | Every pull request and every push to `main` | Yes |
| `e2e-extension-backup.yml` | Pull requests that touch the extension, its bridge, `src/persistence`, `src/domain`, or the specs that cover them | No |
| `e2e-nightly.yml` | Every night at 02:23 UTC, on `main`, and when you start it | No |

A newer push to a pull request cancels its older run. The jobs in `ci.yml`:

| Job | Required on `main` | Runs | Typical time |
| --- | --- | --- | --- |
| CI checks | Yes | `pnpm lint`, `pnpm check:extension`, `pnpm typecheck`, `pnpm test`, and typecheck and tests for `@keepall/relay` and `@keepall/mcp` | about 5 min |
| Button spec | Yes | After CI checks: `pnpm build`, `pnpm build-storybook`, then `pnpm test:buttons` (rendered button sizes and ink across every story and the main routes) | about 3.5 min |
| E2E smoke | Yes | Alongside CI checks: `pnpm build`, then `pnpm test:e2e:smoke` | about 6.5 min (4 min of it is `playwright install-deps`; the tests take about 1 min) |

Branch protection also requires the Vercel deployment. It names the jobs "CI checks", "Button spec" and "E2E smoke", so renaming any of them blocks every merge until the protection rule is updated too.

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
| Backup | `backup-panel` (a note and an image, exported from one browser and restored in another, empty one) |
| Settings | `settings` (tab content; recovery and bulk import links) |
| Tab titles | `page-titles` (library views, item pages, Settings tabs, Review, a translated title) |
| Website | `website-preparation` (titles and share images, content links, Contact validation, information links) |
| Design site | `design-site` (`/design` and its pages) |

On CI a failed test is retried once. When the job fails it uploads `e2e-smoke-report`: the HTML report and the trace of the first failed attempt.

The smoke set is a small part of the suite. The two workflows below run the rest.

### Run the smoke set locally

```sh
pnpm build
pnpm test:e2e:smoke
```

It serves the build with `next start` on port 3180; set `KEEPALL_E2E_PORT` to use another. Add `CI=1` to match CI: four workers, one retry, and a fresh server. Open the report with `pnpm exec playwright show-report`.

### Adding a test to the smoke set

Tag a test only when it covers a critical path the set misses, passes repeatedly under `CI=1`, and takes a few seconds. Leave out tests that time animation or painting (for example "large grids stay painted when card menus open"). Those belong in the full suite.

## Extension and backup E2E

`e2e-extension-backup.yml` runs every `extension-*` spec, `agent-access` (the agent connection through the extension bridge) and the backup specs, in Chromium with two retries. When it fails it uploads `e2e-extension-backup-report`.

The path filter at the top of the workflow decides which pull requests get it. Don't make this check required: GitHub leaves a required check pending when a path filter skips its workflow, so every other pull request would be blocked.

To run the same tests locally:

```sh
pnpm build
pnpm exec playwright test --project=chromium 'e2e/extension-' e2e/agent-access 'backup.*\.spec\.ts'
```

## Nightly full suite

`e2e-nightly.yml` runs everything `pnpm test:e2e` runs, Chromium and Firefox, split into four shards. Each shard makes its own build, uses four workers and retries a failed test twice. A shard that fails uploads `e2e-nightly-report-1` to `-4`, kept for 7 days. A test that passes on a retry is listed as flaky in the log and doesn't fail the run.

`pwa-update` and `button-spec` have their own configs and are not part of it.

To start it by hand, open Actions → Nightly E2E → Run workflow and pick a branch, or:

```sh
gh workflow run e2e-nightly.yml --ref main
```

GitHub offers the button and the command only once the workflow file is on `main`.

To run one shard locally as CI does:

```sh
pnpm build
CI=1 pnpm exec playwright test --shard=1/4
```

### Known flakes

Rerun these alone before you treat a failure as real. The list comes from local runs on a busy machine, before the workflow had ever run on GitHub:

- "media keeps its grid clipping after switching through list view" (`library-cards`)
- "List: search highlights hidden notes and preview fields" (`library-cards`). The Grid version is stable and in the smoke set.
- The About page's animation tests: the footer tests in `about`, `hero-flight` and `hero-motion`. They sample frames of short animations.
- "extension uses actual app controls and styles" (`extension-design-parity`), which can reach its 90 s limit.

### Known failures

These failed again when run alone on a quieter machine, so expect a red nightly run until the tests are fixed. Remove a line when you fix its test:

- "About preserves the stack and uses seven live demos in an asymmetric bento" (`website-preparation`, both widths): expects 10 cards where the page has 7.
- "search excerpts survive virtualized layout changes and clipped titles" (`library-cards`): expects the desktop sidebar to be absent on phones, but the page now hides it with CSS.
- "canceling merge while committing rolls back the whole backup" (`import-cancellation`): the test also holds an unrelated background write, which blocks its own read. It passes on a slow machine.
- "both imports stay available when the active library is empty and Trash has items" (`library-empty-imports`): cause unknown.
- "review limits folder and tag rows while content scrolls and actions stay visible" (`unsorted-review`): cause unknown.
