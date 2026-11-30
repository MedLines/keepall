import type { MetadataRoute } from "next";
import { blogArticles } from "./(app)/blog/articles";
import { guidesFor } from "./(app)/help/content";
import { DEFAULT_SITE_LANGUAGE, SITE_LANGUAGES, WEBSITE_ORIGIN, WEBSITE_ROUTES, sitePath, type SiteLanguage } from "./website-routes";

const absoluteUrl = (lang: SiteLanguage, path: string) => `${WEBSITE_ORIGIN}${sitePath(lang, path)}`;

/** Every website page in every language, each with hreflang links to its other versions. App routes are left out. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    ...WEBSITE_ROUTES,
    ...guidesFor(DEFAULT_SITE_LANGUAGE).map(({ slug }) => `/help/${slug}`),
    ...Object.keys(blogArticles).map((slug) => `/blog/${slug}`),
  ];
  return paths.flatMap((path) => {
    const languages = Object.fromEntries(SITE_LANGUAGES.map((lang) => [lang, absoluteUrl(lang, path)]));
    return SITE_LANGUAGES.map((lang) => ({ url: absoluteUrl(lang, path), alternates: { languages } }));
  });
}
