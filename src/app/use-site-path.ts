import { useLanguage } from "@/i18n/use-translations";
import { sitePath, siteLanguageFor } from "./website-routes";

/**
 * `sitePath` for client components: a website page's path in the current language. On a French page,
 * or in the app with French chosen, "/help/notes" becomes "/fr/help/notes"; app paths stay as they are.
 * Server Components call sitePath(lang, path) with their page's language instead.
 */
export function useSitePath(): (path: string) => string {
  const lang = siteLanguageFor(useLanguage());
  return (path) => sitePath(lang, path);
}
