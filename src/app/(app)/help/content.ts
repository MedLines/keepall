import type { SiteLanguage } from "../../website-routes";
import { guides as englishGuides, type Guide } from "./guides";
import { guides as frenchGuides } from "./guides.fr";
import { guides as arabicGuides } from "./guides.ar";
import { guides as spanishGuides } from "./guides.es";

/**
 * The help guides in each language, typed alike so a translation keeps every guide, section and
 * step (content.test.ts checks the structure matches). Links inside guides keep English paths; the
 * pages pass them through sitePath.
 */
const guidesByLanguage: Record<SiteLanguage, Guide[]> = {
  en: englishGuides,
  fr: frenchGuides,
  ar: arabicGuides,
  es: spanishGuides,
};

export function guidesFor(lang: SiteLanguage): Guide[] {
  return guidesByLanguage[lang];
}

export function getGuide(lang: SiteLanguage, slug: string): Guide | undefined {
  return guidesFor(lang).find((guide) => guide.slug === slug);
}
