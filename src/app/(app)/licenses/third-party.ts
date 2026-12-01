import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";

/** One package, or code copied or compiled into one, as scripts/licenses/notices.mjs writes it. */
export type ThirdPartyNotice = {
  name: string;
  /** Null when the upstream project gives no version for what ships. */
  version: string | null;
  /** SPDX expression, such as "MIT" or "(MIT OR CC0-1.0)". */
  license: string;
  url: string;
  /** Index into ThirdPartyNotices.texts. */
  licenseText: number;
  /** Index into ThirdPartyNotices.texts, for an Apache NOTICE file. */
  noticeText: number | null;
  /** An English remark on what the entry covers. */
  note: string | null;
};

/** Each distinct licence and NOTICE body is in `texts` once; entries point at it. */
export type ThirdPartyNotices = { texts: string[]; packages: ThirdPartyNotice[]; assets: ThirdPartyNotice[] };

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

/**
 * Notices grouped by licence, the largest group first, then by licence id. Within a group, entries with
 * the same licence and NOTICE texts share one cluster, so each text renders once.
 */
export function groupByLicense(notices: ThirdPartyNotice[]) {
  const groups = new Map<string, Map<string, ThirdPartyNotice[]>>();
  for (const notice of notices) {
    const clusters = groups.get(notice.license) ?? new Map<string, ThirdPartyNotice[]>();
    const key = `${notice.licenseText}:${notice.noticeText}`;
    clusters.set(key, [...(clusters.get(key) ?? []), notice]);
    groups.set(notice.license, clusters);
  }
  return [...groups].map(([license, clusters]) => ({ license, clusters: [...clusters.values()], count: [...clusters.values()].flat().length }))
    .sort((a, b) => b.count - a.count || a.license.localeCompare(b.license));
}

/** A stable fragment id for a licence group: "(MIT OR CC0-1.0)" → "license-mit-or-cc0-1-0". */
export const licenseAnchor = (license: string) => `license-${license.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
