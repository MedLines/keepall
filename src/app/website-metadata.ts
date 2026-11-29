import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DEFAULT_SITE_LANGUAGE, SITE_LANGUAGES, sitePath, type SiteLanguage } from "./website-routes";

/** Open Graph locale of each website language. */
export const OPEN_GRAPH_LOCALES: Record<SiteLanguage, string> = { en: "en_US", fr: "fr_FR", ar: "ar_AR", es: "es_ES" };

/**
 * `alternates` for a website page: its canonical URL in `lang`, plus hreflang links to every language
 * version, with English as x-default. Takes the English path.
 */
function siteAlternates(lang: SiteLanguage, path: string) {
  return {
    canonical: sitePath(lang, path),
    languages: {
      ...Object.fromEntries(SITE_LANGUAGES.map((language) => [language, sitePath(language, path)])),
      "x-default": sitePath(DEFAULT_SITE_LANGUAGE, path),
    },
  } satisfies Metadata["alternates"];
}

/**
 * The language-dependent metadata every website page needs: canonical and hreflang links, and Open Graph
 * and Twitter cards with the page's title, description, URL, locale, and the shared share image with
 * its alt text in `lang`. Takes the English path. Pages set their own `title` and `description` beside it.
 *
 * @example { title, description, ...websitePageMetadata("fr", "/help/notes", { title, description }) }
 */
export function websitePageMetadata(lang: SiteLanguage, path: string, share: { title: string; description: string; type?: "website" | "article" }) {
  const { title, description, type = "website" } = share;
  const imageAlt = getTranslations(lang, "SiteShell")("shareImageAlt");
  return {
    alternates: siteAlternates(lang, path),
    openGraph: {
      type,
      siteName: "Keepall",
      url: sitePath(lang, path),
      title,
      description,
      locale: OPEN_GRAPH_LOCALES[lang],
      alternateLocale: SITE_LANGUAGES.filter((other) => other !== lang).map((other) => OPEN_GRAPH_LOCALES[other]),
      images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: imageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: "/twitter-image.png", alt: imageAlt }],
    },
  } satisfies Pick<Metadata, "alternates" | "openGraph" | "twitter">;
}
