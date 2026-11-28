import type { SiteLanguage } from "../website-routes";
import type { BlogArticleContent } from "./blog-article";
import { article as browserBookmarks } from "./browser-bookmarks/article";
import { article as designReferenceLibrary } from "./design-reference-library/article";
import { article as projectResearch } from "./project-research/article";
import { article as searchableScreenshots } from "./searchable-screenshots/article";

/**
 * Every blog article in every language. French reuses English until <slug>/article.fr.tsx exists;
 * then import it here in place of the English one.
 */
export const blogArticles = {
  "browser-bookmarks": { en: browserBookmarks, fr: browserBookmarks },
  "design-reference-library": { en: designReferenceLibrary, fr: designReferenceLibrary },
  "project-research": { en: projectResearch, fr: projectResearch },
  "searchable-screenshots": { en: searchableScreenshots, fr: searchableScreenshots },
} satisfies Record<string, Record<SiteLanguage, BlogArticleContent>>;

export type BlogSlug = keyof typeof blogArticles;
