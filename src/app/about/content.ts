import { useLanguage } from "@/i18n/use-translations";
import { siteLanguageFor, type SiteLanguage } from "../website-routes";
import { demoSamples as englishSamples, type AboutDemoSamples } from "./demo-samples";
import { demoSamples as frenchSamples } from "./demo-samples.fr";
import { demoSamples as arabicSamples } from "./demo-samples.ar";

export type { AboutDemoSamples } from "./demo-samples";

/** The /about demos' sample library in each language, typed alike so a translation keeps every sample. */
const samplesByLanguage: Record<SiteLanguage, AboutDemoSamples> = {
  en: englishSamples,
  fr: frenchSamples,
  ar: arabicSamples,
};

/** The sample library for a client demo, in the page's language. */
export function useDemoSamples(): AboutDemoSamples {
  return samplesByLanguage[siteLanguageFor(useLanguage())];
}
