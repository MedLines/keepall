import type { Messages } from "./messages/en";
import type { TranslatedLanguage } from "./catalogue-loader";

/** The browser build of ./catalogue-loader.ts: each translated catalogue is its own chunk, fetched when that language is in use. */
export const bundledCatalogues: Partial<Record<TranslatedLanguage, Messages>> = {};

export function importCatalogue(language: TranslatedLanguage): Promise<Messages> {
  if (language === "ar") return import("./messages/ar").then((module) => module.ar);
  if (language === "es") return import("./messages/es").then((module) => module.es);
  return import("./messages/fr").then((module) => module.fr);
}
