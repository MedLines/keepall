import type { Metadata } from "next";
import { DEFAULT_SITE_LANGUAGE, SITE_LANGUAGES, sitePath, type SiteLanguage } from "./website-routes";

export const websiteOpenGraphImage = {
  url: "/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: "Keepall, a personal library for links, notes, images, videos, and documents, with a view of the app",
};

export const websiteTwitterImage = {
  url: "/twitter-image.png",
  alt: websiteOpenGraphImage.alt,
};

/**
 * `alternates` for a website page: its canonical URL in `lang`, plus hreflang links to every language
 * version, with English as x-default. Takes the English path.
 *
 * @example alternates: siteAlternates("fr", "/help/notes") // canonical /fr/help/notes
 */
export function siteAlternates(lang: SiteLanguage, path: string) {
  return {
    canonical: sitePath(lang, path),
    languages: {
      ...Object.fromEntries(SITE_LANGUAGES.map((language) => [language, sitePath(language, path)])),
      "x-default": sitePath(DEFAULT_SITE_LANGUAGE, path),
    },
  } satisfies Metadata["alternates"];
}
