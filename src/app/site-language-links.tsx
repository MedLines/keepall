import Link from "next/link";
import { SITE_LANGUAGE_NAMES, SITE_LANGUAGES, sitePath, type SiteLanguage } from "./website-routes";

/**
 * Links to the current website page in each other language, named in that language ("Français").
 * `path` is the page's English path.
 */
export function SiteLanguageLinks({ lang, path, className }: { lang: SiteLanguage; path: string; className?: string }) {
  return SITE_LANGUAGES.filter((other) => other !== lang).map((other) => (
    <Link key={other} href={sitePath(other, path)} hrefLang={other} lang={other} className={className}>{SITE_LANGUAGE_NAMES[other]}</Link>
  ));
}
