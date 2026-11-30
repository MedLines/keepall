import type { NamespaceKeys, NestedKeyOf } from "use-intl/core";
import { PSEUDO_LANGUAGE, RTL_PSEUDO_LANGUAGE, isLanguage, type Language } from "./locales";
import { en } from "./messages/en";
// Imported by alias: browser builds of the app swap this module (next.config.ts).
import { bundledCatalogues, importCatalogue, type TranslatedLanguage } from "@/i18n/catalogue-loader";
import { pseudoCatalogue, pseudoRtlMessage } from "./pseudo";

/** A top-level or nested group of the catalogue, such as "ThemeControl" or "SiteShell". */
export type Namespace = NamespaceKeys<typeof en, NestedKeyOf<typeof en>>;

// Every catalogue matches English key for key (Messages); the casts keep English's literal types for checking.
const loaded = new Map<Language, typeof en>([["en", en]]);
for (const [language, messages] of Object.entries(bundledCatalogues)) loaded.set(language as Language, messages as typeof en);
const loading = new Map<Language, Promise<typeof en>>();

/**
 * The message catalogue for a language, when it is at hand: always on the server and for English and the
 * pseudo-locales; in the browser once loadCatalogue has fetched it. No React here, so Server Components
 * can use it (see ./server.ts).
 */
export function loadedCatalogue(language: Language): typeof en | undefined {
  if (!loaded.has(language)) {
    if (language === PSEUDO_LANGUAGE) loaded.set(language, pseudoCatalogue(en));
    if (language === RTL_PSEUDO_LANGUAGE) loaded.set(language, pseudoCatalogue(en, pseudoRtlMessage));
  }
  return loaded.get(language);
}

/** The message catalogue for a language that is at hand, otherwise English. */
export function catalogue(language: Language): typeof en {
  return loadedCatalogue(language) ?? en;
}

/**
 * Fetches a language's catalogue, always as the same promise, so React's use() can wait on it.
 * It never rejects: when the fetch fails it resolves with English, and the page stays in English.
 */
export function loadCatalogue(language: Language): Promise<typeof en> {
  let pending = loading.get(language);
  if (!pending) {
    const ready = loadedCatalogue(language);
    pending = ready ? Promise.resolve(ready) : importCatalogue(language as TranslatedLanguage).then(
      (messages) => {
        loaded.set(language, messages as typeof en);
        return messages as typeof en;
      },
      () => en,
    );
    loading.set(language, pending);
  }
  return pending;
}

// The language init script has already set <html lang> to the language this page will show, so its
// catalogue starts loading alongside the rest of the page's JavaScript, before hydration.
if (typeof document !== "undefined" && isLanguage(document.documentElement.lang)) void loadCatalogue(document.documentElement.lang);
