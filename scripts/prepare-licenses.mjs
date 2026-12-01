// Writes generated/third-party-licenses.json, which the /licenses page renders: every production
// dependency (transitively) and every file copied out of a package into public/, with its licence and
// NOTICE texts (scripts/licenses/notices.mjs). Generated at dev and build time rather than committed,
// because the installed tree differs by platform (sharp's and Next's native binaries).
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { licenseProblems, websiteNotices } from "./licenses/notices.mjs";

const root = process.cwd();
const notices = websiteNotices(root);
const problems = licenseProblems([...notices.packages, ...notices.assets]);
if (problems.length) {
  throw new Error(`Third-party licences need review (scripts/licenses/notices.mjs):\n${problems.map((problem) => `- ${problem}`).join("\n")}`);
}
const target = path.join(root, "generated", "third-party-licenses.json");
await mkdir(path.dirname(target), { recursive: true });
await writeFile(target, JSON.stringify(notices) + "\n");
