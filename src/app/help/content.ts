import type { SiteLanguage } from "../website-routes";
import { guides as englishGuides, type Guide } from "./guides";

/**
 * The help guides in each language, typed alike so a translation keeps every guide, section and
 * step. French reuses English until guides.fr.ts (with focused-guides.fr.ts and agents-guide.fr.ts)
 * exists. Links inside guides keep English paths; the pages pass them through sitePath.
 */
const guidesByLanguage: Record<SiteLanguage, Guide[]> = {
  en: englishGuides,
  fr: englishGuides,
};

export function guidesFor(lang: SiteLanguage): Guide[] {
  return guidesByLanguage[lang];
}

export function getGuide(lang: SiteLanguage, slug: string): Guide | undefined {
  return guidesFor(lang).find((guide) => guide.slug === slug);
}
