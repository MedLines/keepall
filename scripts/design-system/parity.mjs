// Deterministic code ↔ Figma parity check. Reads design-system/manifest.code.json,
// design-system/manifest.figma.json and design-system/parity.config.json, prints a table, and
// exits 1 when anything is red. Code wins every disagreement; a red row names the Figma fix.
// The comparison itself lives in parity-check.mjs.
// usage: node scripts/design-system/parity.mjs [--all]   (--all also prints green rows)
import { readFileSync } from "node:fs";
import path from "node:path";
import { checkParity, exitCode, formatReport } from "./parity-check.mjs";

const root = process.cwd();
const read = (file) => JSON.parse(readFileSync(path.join(root, "design-system", file), "utf8"));
const rows = checkParity({ code: read("manifest.code.json"), figma: read("manifest.figma.json"), config: read("parity.config.json") });
for (const line of formatReport(rows, { showAll: process.argv.includes("--all") })) console.log(line);
process.exit(exitCode(rows));
