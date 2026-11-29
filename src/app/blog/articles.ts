import type { SiteLanguage } from "../website-routes";
import type { BlogArticleContent } from "./blog-article";
import { article as browserBookmarks } from "./browser-bookmarks/article";
import { article as browserBookmarksFr } from "./browser-bookmarks/article.fr";
import { article as browserBookmarksAr } from "./browser-bookmarks/article.ar";
import { article as designReferenceLibrary } from "./design-reference-library/article";
import { article as designReferenceLibraryFr } from "./design-reference-library/article.fr";
import { article as designReferenceLibraryAr } from "./design-reference-library/article.ar";
import { article as projectResearch } from "./project-research/article";
import { article as projectResearchFr } from "./project-research/article.fr";
import { article as projectResearchAr } from "./project-research/article.ar";
import { article as searchableScreenshots } from "./searchable-screenshots/article";
import { article as searchableScreenshotsFr } from "./searchable-screenshots/article.fr";
import { article as searchableScreenshotsAr } from "./searchable-screenshots/article.ar";

/** Every blog article in every language: <slug>/article.tsx in English, <slug>/article.fr.tsx in French, <slug>/article.ar.tsx in Arabic. */
export const blogArticles = {
  "browser-bookmarks": { en: browserBookmarks, fr: browserBookmarksFr, ar: browserBookmarksAr },
  "design-reference-library": { en: designReferenceLibrary, fr: designReferenceLibraryFr, ar: designReferenceLibraryAr },
  "project-research": { en: projectResearch, fr: projectResearchFr, ar: projectResearchAr },
  "searchable-screenshots": { en: searchableScreenshots, fr: searchableScreenshotsFr, ar: searchableScreenshotsAr },
} satisfies Record<string, Record<SiteLanguage, BlogArticleContent>>;

export type BlogSlug = keyof typeof blogArticles;
