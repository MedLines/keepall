// Before a push, regenerates the extension files built from src/ (see docs/ci.md, "Extension build") and stops the
// push when they changed, so "CI checks" never fails on a stale copy. Installed by scripts/install-git-hooks.mjs.
// `git push --no-verify` skips it.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const GENERATED = ["extension/drawer-styles.js", "extension/note-preview.js", "extension/THIRD_PARTY_NOTICES.txt"];
const INPUTS = ["src", "extension", "package.json", "pnpm-lock.yaml", "scripts/build-extension-preview.mjs", "scripts/extension-swc-loader.cjs", "scripts/licenses"];

const git = (...args) => spawnSync("git", args, { encoding: "utf8" });
const pass = (note) => { if (note) console.error(`pre-push: ${note}`); process.exit(0); };

// Git sends one line per ref: <local ref> <local sha> <remote ref> <remote sha>. Only the checked-out commit can be built.
const head = git("rev-parse", "HEAD").stdout.trim();
if (!readFileSync(0, "utf8").split("\n").some((line) => line.split(" ")[1] === head)) pass();

// No origin/main to compare with (status 128): check anyway.
if (git("diff", "--quiet", "origin/main...HEAD", "--", ...INPUTS).status === 0) pass();
// The files depend on the installed package versions, so packages that don't match the lockfile would build wrong ones.
const installed = "node_modules/.pnpm/lock.yaml";
if (!existsSync(installed) || readFileSync(installed, "utf8") !== readFileSync("pnpm-lock.yaml", "utf8")) {
  pass("extension files not checked: the installed packages don't match pnpm-lock.yaml. Run pnpm install.");
}
// A build would mix uncommitted source into the files, so leave this push to CI.
const uncommitted = git("status", "--porcelain", "--", ...INPUTS, ...GENERATED.map((file) => `:(exclude)${file}`)).stdout;
if (uncommitted) pass("extension files not checked: src/ or extension/ has uncommitted changes.");

const build = spawnSync(process.execPath, ["scripts/build-extension-preview.mjs"], { encoding: "utf8" });
if (build.status !== 0) {
  console.error(`pre-push: the extension build failed.\n${build.stderr || build.stdout}`);
  process.exit(1);
}
const stale = git("status", "--porcelain", "--", ...GENERATED).stdout.trimEnd();
if (!stale) pass();
console.error(`pre-push: the extension's generated files were out of date. They are regenerated now; commit them and push again:
${stale}

  git commit -m "chore(extension): regenerate the built files" -- ${GENERATED.join(" ")}
`);
process.exit(1);
