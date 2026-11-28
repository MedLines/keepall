import type { SiteLanguage } from "../website-routes";
import type { BlogArticleContent } from "./blog-article";
import { article as browserBookmarks } from "./browser-bookmarks/article";
import { article as browserBookmarksFr } from "./browser-bookmarks/article.fr";
import { article as designReferenceLibrary } from "./design-reference-library/article";
import { article as designReferenceLibraryFr } from "./design-reference-library/article.fr";
import { article as projectResearch } from "./project-research/article";
import { article as projectResearchFr } from "./project-research/article.fr";
import { article as searchableScreenshots } from "./searchable-screenshots/article";
import { article as searchableScreenshotsFr } from "./searchable-screenshots/article.fr";

/** Every blog article in every language: <slug>/article.tsx in English, <slug>/article.fr.tsx in French. */
export const blogArticles = {
  "browser-bookmarks": { en: browserBookmarks, fr: browserBookmarksFr },
  "design-reference-library": { en: designReferenceLibrary, fr: designReferenceLibraryFr },
  "project-research": { en: projectResearch, fr: projectResearchFr },
  "searchable-screenshots": { en: searchableScreenshots, fr: searchableScreenshotsFr },
} satisfies Record<string, Record<SiteLanguage, BlogArticleContent>>;

export type BlogSlug = keyof typeof blogArticles;
