#!/usr/bin/env node
// PostToolUse hook: lint only the file Claude just edited and feed problems back.
// The file is linted by the checkout that owns it (the nearest folder with a .git file or
// directory, so a worktree under .claude/worktrees lints with its own config and node_modules).
// Only files inside the session's project (CLAUDE_PROJECT_DIR, which includes its worktrees) are linted.
// A checkout without the linter installed is skipped with a note, so the gap is visible.
// .ts/.tsx -> Oxlint (oxlint.config.mts); src/app/styles/*.css -> Stylelint.
// Errors: exit 2, which returns stderr to Claude and blocks until fixed.
// Oxlint warnings only (unused code, restyling a design-system component): exit 0 with the
// warnings as additional context, so Claude sees them without being blocked.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const file = input.tool_input?.file_path ?? input.tool_response?.filePath;
if (!file) process.exit(0);
const project = path.resolve(process.env.CLAUDE_PROJECT_DIR || process.cwd());
const absolute = path.resolve(project, file);
if (!existsSync(absolute)) process.exit(0);
const inProject = path.relative(project, absolute);
if (inProject.startsWith("..") || path.isAbsolute(inProject)) process.exit(0);

let root = path.dirname(absolute);
while (!existsSync(path.join(root, ".git"))) {
  if (root === path.dirname(root)) process.exit(0);
  root = path.dirname(root);
}
const relative = path.relative(root, absolute);
if (relative.split(path.sep).includes("node_modules")) process.exit(0);

let tool;
if (/\.(ts|tsx)$/.test(relative)) tool = ["oxlint", "--no-error-on-unmatched-pattern", relative];
else if (/^src\/app\/styles\/[^/]+\.css$/.test(relative)) tool = ["stylelint", relative];
else process.exit(0);

const bin = path.join(root, "node_modules", ".bin", tool[0]);
if (!existsSync(bin)) {
  const additionalContext = `Not linted: ${tool[0]} is not installed in ${root}. Run pnpm install there to turn the gate on.`;
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext } }));
  process.exit(0);
}
const result = spawnSync(bin, tool.slice(1), { cwd: root, encoding: "utf8" });
const warningsOnly = tool[0] === "oxlint" && result.status === 0 && /\bwarning\b/.test(result.stdout);
if (warningsOnly) {
  const additionalContext = `Oxlint warnings in ${relative} (not blocking; fix the ones your edit introduced):\n${result.stdout.trim()}`;
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext } }));
  process.exit(0);
}
if (result.status === 0) process.exit(0);

const output = result.error ? `${tool[0]} could not run: ${result.error.message}` : `${result.stdout}${result.stderr}`.trim();
process.stderr.write(`${tool[0]} found problems in ${relative}. Fix them using the design-system rules in AGENTS.md:\n${output}\n`);
process.exit(2);
