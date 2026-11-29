import Link from "next/link";
import { languageDirection } from "@/i18n/locales";
import { SITE_LANGUAGE_NAMES, SITE_LANGUAGES, sitePath, type SiteLanguage } from "./website-routes";

/**
 * Links to the current website page in each other language, named in that language ("Français", "العربية", "Español").
 * `path` is the page's English path. A right-to-left name carries its own `dir`.
 */
export function SiteLanguageLinks({ lang, path, className }: { lang: SiteLanguage; path: string; className?: string }) {
  return SITE_LANGUAGES.filter((other) => other !== lang).map((other) => (
    <Link key={other} href={sitePath(other, path)} hrefLang={other} lang={other} dir={languageDirection(other) === "rtl" ? "rtl" : undefined} className={className}>{SITE_LANGUAGE_NAMES[other]}</Link>
  ));
}
