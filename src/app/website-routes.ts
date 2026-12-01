/** The production origin: metadataBase for page metadata, and the host of the sitemap's URLs. */
export const WEBSITE_ORIGIN = "https://www.keepall.app";

/** The website's pages at their English URLs. Each also exists in French under /fr, in Arabic under /ar and in Spanish under /es (see sitePath). */
export const WEBSITE_ROUTES = ["/about", "/help", "/contact", "/changelog", "/privacy", "/licenses", "/extension-privacy", "/blog"] as const;

/** Languages of the website pages. English keeps today's URLs; every other language adds its own prefix. */
export const SITE_LANGUAGES = ["en", "fr", "ar", "es"] as const;
export type SiteLanguage = (typeof SITE_LANGUAGES)[number];
export const DEFAULT_SITE_LANGUAGE: SiteLanguage = "en";

/** Each language's own name, for the language switch. Autonyms are not translated. */
export const SITE_LANGUAGE_NAMES: Record<SiteLanguage, string> = { en: "English", fr: "Français", ar: "العربية", es: "Español" };

/** URL prefixes of the languages that have one ("/fr", "/ar", "/es"); English has none. */
export const SITE_LANGUAGE_PREFIXES = SITE_LANGUAGES.filter((lang) => lang !== DEFAULT_SITE_LANGUAGE).map((lang) => `/${lang}`);

const isEnglishWebsitePath = (pathname: string) =>
  WEBSITE_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));

/** The website language for an interface language: French for "fr", Arabic for "ar", Spanish for "es", English for the rest (en-XA and ar-XB included). */
export function siteLanguageFor(language: string): SiteLanguage {
  return (SITE_LANGUAGES as readonly string[]).includes(language) ? language as SiteLanguage : DEFAULT_SITE_LANGUAGE;
}

/** The language of a website page, or null for an app route ("/", "/settings", "/items/…"). */
export function siteLanguageOf(pathname: string): SiteLanguage | null {
  for (const lang of SITE_LANGUAGES) {
    if (lang === DEFAULT_SITE_LANGUAGE) continue;
    const prefix = `/${lang}`;
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return isEnglishWebsitePath(pathname.slice(prefix.length)) ? lang : null;
    }
  }
  return isEnglishWebsitePath(pathname) ? DEFAULT_SITE_LANGUAGE : null;
}

export function isWebsitePathname(pathname: string): boolean {
  return siteLanguageOf(pathname) !== null;
}

/**
 * A website page's path in a language: sitePath("fr", "/help/notes#write") → "/fr/help/notes#write".
 * Takes the English path. English and app paths ("/", "/settings#backup") come back unchanged, so any
 * internal href can go through it.
 */
export function sitePath(lang: SiteLanguage, path: string): string {
  if (lang === DEFAULT_SITE_LANGUAGE) return path;
  const pathname = path.split(/[?#]/, 1)[0];
  return isEnglishWebsitePath(pathname) ? `/${lang}${path}` : path;
}

/** A page's link builder: sitePath bound to the page's language, passed to content modules. */
export type SitePath = (path: string) => string;

export function sitePathFor(lang: SiteLanguage): SitePath {
  return (path) => sitePath(lang, path);
}
