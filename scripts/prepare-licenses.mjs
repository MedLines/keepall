// Writes generated/third-party-licenses.json, which the /licenses page renders: every production
// dependency (transitively) and the code and files copied or compiled into them, with their licence and
// NOTICE texts (scripts/licenses/notices.mjs), each distinct text stored once. Generated at dev and
// build time rather than committed, because the installed tree differs by platform (sharp's and
// Next's native binaries).
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { licenseProblems, websiteNotices, withSharedTexts } from "./licenses/notices.mjs";

const root = process.cwd();
const notices = websiteNotices(root);
const problems = licenseProblems([...notices.packages, ...notices.assets]);
if (problems.length) {
  const message = `Third-party licences need review (scripts/licenses/notices.mjs):\n${problems.map((problem) => `- ${problem}`).join("\n")}`;
  // `pnpm dev` passes --warn so a new or platform-specific package does not block local work; the build stays strict.
  if (!process.argv.includes("--warn")) throw new Error(message);
  console.warn(`Warning: ${message}`);
}
const target = path.join(root, "generated", "third-party-licenses.json");
await mkdir(path.dirname(target), { recursive: true });
await writeFile(target, JSON.stringify(withSharedTexts(notices)) + "\n");
