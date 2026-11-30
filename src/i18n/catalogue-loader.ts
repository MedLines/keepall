import type { Messages } from "./messages/en";
import { ar } from "./messages/ar";
import { es } from "./messages/es";
import { fr } from "./messages/fr";

/**
 * Where the translated catalogues come from. This version bundles all of them, for the server (Server
 * Components and server rendering need any language synchronously), tests, Storybook and the extension
 * drawer. Browser builds of the app swap in ./catalogue-loader.client.ts (next.config.ts), which fetches
 * only the language in use.
 */
export type TranslatedLanguage = "ar" | "es" | "fr";

export const bundledCatalogues: Partial<Record<TranslatedLanguage, Messages>> = { ar, es, fr };

export function importCatalogue(language: TranslatedLanguage): Promise<Messages> {
  return Promise.resolve(bundledCatalogues[language] as Messages);
}
