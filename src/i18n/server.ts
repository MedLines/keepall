import "server-only";
import { createTranslator } from "use-intl/core";
import { catalogue, type Namespace } from "./catalogue";
import type { Language } from "./locales";

// Server builds bundle every catalogue (./catalogue-loader.ts), so catalogue() has each language at hand.

/**
 * Interface text for a Server Component, such as a website page, in the page's language rather than
 * the device preference. Keys and ICU arguments are typed against English, as with useTranslations.
 *
 * @example const t = getTranslations(lang, "SiteShell"); t("skipToContent")
 */
export function getTranslations<N extends Namespace>(language: Language, namespace: N) {
  return createTranslator({ locale: language, messages: catalogue(language), namespace });
}
