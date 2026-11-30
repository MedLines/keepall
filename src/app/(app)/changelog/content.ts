import type { SiteLanguage } from "../../website-routes";
import { changelogEntries, type ChangelogEntry } from "./entries";
import { changelogEntries as frenchChangelogEntries } from "./entries.fr";
import { changelogEntries as arabicChangelogEntries } from "./entries.ar";
import { changelogEntries as spanishChangelogEntries } from "./entries.es";

/**
 * The changelog in each language, typed alike so a translation keeps every entry and note. Guide
 * links keep English paths; the page localises them.
 */
const entriesByLanguage: Record<SiteLanguage, ChangelogEntry[]> = {
  en: changelogEntries,
  fr: frenchChangelogEntries,
  ar: arabicChangelogEntries,
  es: spanishChangelogEntries,
};

export function changelogEntriesFor(lang: SiteLanguage): ChangelogEntry[] {
  return entriesByLanguage[lang];
}
