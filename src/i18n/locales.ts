/**
 * Languages Keepall's interface can show. A language is the BCP 47 tag of one message catalogue
 * in src/i18n/messages. The pseudo-locales are built from English for development: "en-XA" shows
 * untranslated text and tight layouts, "ar-XB" lays the interface out right to left.
 */
export const LANGUAGES = ["en", "fr", "ar", "es", "en-XA", "ar-XB"] as const;
export type Language = (typeof LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = "en";
export const PSEUDO_LANGUAGE: Language = "en-XA";
export const RTL_PSEUDO_LANGUAGE: Language = "ar-XB";
const PSEUDO_LANGUAGES: readonly string[] = [PSEUDO_LANGUAGE, RTL_PSEUDO_LANGUAGE];

/** What the language picker offers: the pseudo-locales only outside production builds. */
export const AVAILABLE_LANGUAGES: readonly Language[] = process.env.NODE_ENV === "production"
  ? LANGUAGES.filter((language) => !PSEUDO_LANGUAGES.includes(language))
  : LANGUAGES;

/**
 * Languages whose translation a fluent speaker has not checked yet. People can still choose them in
 * the picker and open their website pages, but a browser that prefers one starts in English.
 * Remove a language from this list once its review is done.
 */
export const UNREVIEWED_LANGUAGES: readonly Language[] = ["ar", "es"];

/** The languages a browser's preference can pick on its own: the available ones a fluent speaker has checked. */
export const BROWSER_MATCHED_LANGUAGES: readonly Language[] = AVAILABLE_LANGUAGES.filter((language) => !UNREVIEWED_LANGUAGES.includes(language));

/** Scripts written right to left, by base language. ar-XB, the right-to-left pseudo-locale, counts as Arabic. */
export const RTL_LANGUAGES: readonly string[] = ["ar", "he", "fa", "ur"];

/** The direction for <html dir> and anything else laid out in a language: "rtl" for Arabic, Hebrew, Persian and Urdu. */
export function languageDirection(language: string): "ltr" | "rtl" {
  return RTL_LANGUAGES.includes(baseLanguage(language)) ? "rtl" : "ltr";
}

function baseLanguage(tag: string): string {
  return tag.split("-")[0].toLowerCase();
}

export function isLanguage(value: string | null | undefined, available: readonly Language[] = AVAILABLE_LANGUAGES): value is Language {
  return (available as readonly string[]).includes(value ?? "");
}


/** The first checked language that matches the browser's preferred languages, or English. */
export function matchBrowserLanguage(browserLanguages: readonly string[], available: readonly Language[] = BROWSER_MATCHED_LANGUAGES): Language {
  for (const tag of browserLanguages) {
    const exact = available.find((language) => language.toLowerCase() === tag.toLowerCase());
    if (exact && !PSEUDO_LANGUAGES.includes(exact)) return exact;
    const base = available.find((language) => language === baseLanguage(tag));
    if (base) return base;
  }
  return DEFAULT_LANGUAGE;
}

/**
 * The locale for dates and numbers. It keeps the browser's regional variant of the interface
 * language (en-GB dates for an en-GB browser showing English) and otherwise uses the language
 * itself, so dates never switch language mid-sentence.
 */
export function formatLocaleFor(language: Language, browserLanguages: readonly string[]): string {
  const base = baseLanguage(language);
  return browserLanguages.find((tag) => baseLanguage(tag) === base) ?? language;
}

/** Each language's name in that language, for the picker. */
export function languageName(language: Language): string {
  if (PSEUDO_LANGUAGES.includes(language)) return `Pseudo-locale (${language})`;
  const name = new Intl.DisplayNames([language], { type: "language" }).of(language) ?? language;
  // A picker entry starts with a capital, as a list item does ("Français", not "français").
  return name.charAt(0).toLocaleUpperCase(language) + name.slice(1);
}
