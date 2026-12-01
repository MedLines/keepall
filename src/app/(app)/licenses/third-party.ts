import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";

/** One package or copied file and its licence, as scripts/licenses/notices.mjs writes it. */
export type ThirdPartyNotice = {
  name: string;
  /** Null for a file copied out of a package (a font, a model) rather than a package itself. */
  version: string | null;
  /** SPDX expression, such as "MIT" or "(MIT OR CC0-1.0)". */
  license: string;
  url: string;
  licenseText: string;
  noticeText: string | null;
};

export type ThirdPartyNotices = { packages: ThirdPartyNotice[]; assets: ThirdPartyNotice[] };

/**
 * The notices scripts/prepare-licenses.mjs generated for this build (`pnpm dev` and `pnpm build` run
 * it). Read at render time, so the static page reflects the packages installed where it was built.
 */
export function readThirdPartyNotices(): ThirdPartyNotices {
  const file = path.join(process.cwd(), "generated", "third-party-licenses.json");
  try {
    return JSON.parse(readFileSync(file, "utf8")) as ThirdPartyNotices;
  } catch (error) {
    throw new Error(`Missing ${file}. Run node scripts/prepare-licenses.mjs.`, { cause: error });
  }
}

/** Notices grouped by licence, the largest group first, then by licence id. */
export function groupByLicense(notices: ThirdPartyNotice[]) {
  const groups = new Map<string, ThirdPartyNotice[]>();
  for (const notice of notices) groups.set(notice.license, [...(groups.get(notice.license) ?? []), notice]);
  return [...groups].map(([license, items]) => ({ license, items }))
    .sort((a, b) => b.items.length - a.items.length || a.license.localeCompare(b.license));
}

/** A stable fragment id for a licence group: "(MIT OR CC0-1.0)" → "license-mit-or-cc0-1-0". */
export const licenseAnchor = (license: string) => `license-${license.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
