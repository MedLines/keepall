// Runs after `pnpm install` (the "prepare" script): installs the pre-push hook. Never replaces a hook that is already
// there. All worktrees share one hooks folder, so the hook does nothing on a branch without the script.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const { status, stdout } = spawnSync("git", ["rev-parse", "--git-path", "hooks"], { encoding: "utf8" });
if (!process.env.CI && !process.env.VERCEL && status === 0) {
  const hook = path.resolve(stdout.trim(), "pre-push");
  // The hook only saves a CI run, so a missing Node (a Git app without the shell's PATH) or a hooks folder that
  // can't be written never blocks a push or an install.
  try {
    if (!existsSync(hook)) {
      mkdirSync(path.dirname(hook), { recursive: true });
      writeFileSync(hook, `#!/bin/sh
# Installed by scripts/install-git-hooks.mjs.
[ -f scripts/git-hooks/pre-push.mjs ] && command -v node >/dev/null || exit 0
exec node scripts/git-hooks/pre-push.mjs
`, { mode: 0o755 });
    }
  } catch (error) {
    console.warn(`pre-push hook not installed: ${error.message}`);
  }
}
