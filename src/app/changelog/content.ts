import type { SiteLanguage } from "../website-routes";
import { changelogEntries, type ChangelogEntry } from "./entries";

/**
 * The changelog in each language, typed alike so a translation keeps every entry and note. French
 * reuses English until entries.fr.ts exists. Guide links keep English paths; the page localises them.
 */
const entriesByLanguage: Record<SiteLanguage, ChangelogEntry[]> = {
  en: changelogEntries,
  fr: changelogEntries,
};

export function changelogEntriesFor(lang: SiteLanguage): ChangelogEntry[] {
  return entriesByLanguage[lang];
}
