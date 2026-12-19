import type { SiteLanguage } from "../../website-routes";
import type { BlogArticleContent } from "./blog-article";
import { article as browserBookmarks } from "./browser-bookmarks/article";
import { article as browserBookmarksFr } from "./browser-bookmarks/article.fr";
import { article as browserBookmarksAr } from "./browser-bookmarks/article.ar";
import { article as browserBookmarksEs } from "./browser-bookmarks/article.es";
import { article as designReferenceLibrary } from "./design-reference-library/article";
import { article as designReferenceLibraryFr } from "./design-reference-library/article.fr";
import { article as designReferenceLibraryAr } from "./design-reference-library/article.ar";
import { article as designReferenceLibraryEs } from "./design-reference-library/article.es";
import { article as projectResearch } from "./project-research/article";
import { article as projectResearchFr } from "./project-research/article.fr";
import { article as projectResearchAr } from "./project-research/article.ar";
import { article as projectResearchEs } from "./project-research/article.es";
import { article as searchableScreenshots } from "./searchable-screenshots/article";
import { article as searchableScreenshotsFr } from "./searchable-screenshots/article.fr";
import { article as searchableScreenshotsAr } from "./searchable-screenshots/article.ar";
import { article as searchableScreenshotsEs } from "./searchable-screenshots/article.es";
import { article as keepallVsRaindrop } from "./keepall-vs-raindrop/article";
import { article as keepallVsRaindropFr } from "./keepall-vs-raindrop/article.fr";
import { article as keepallVsRaindropAr } from "./keepall-vs-raindrop/article.ar";
import { article as keepallVsRaindropEs } from "./keepall-vs-raindrop/article.es";
import { article as keepallVsMymind } from "./keepall-vs-mymind/article";
import { article as keepallVsMymindFr } from "./keepall-vs-mymind/article.fr";
import { article as keepallVsMymindAr } from "./keepall-vs-mymind/article.ar";
import { article as keepallVsMymindEs } from "./keepall-vs-mymind/article.es";
import { article as localFirstBookmarkManager } from "./local-first-bookmark-manager/article";
import { article as localFirstBookmarkManagerFr } from "./local-first-bookmark-manager/article.fr";
import { article as localFirstBookmarkManagerAr } from "./local-first-bookmark-manager/article.ar";
import { article as localFirstBookmarkManagerEs } from "./local-first-bookmark-manager/article.es";

/** Every blog article in every language: <slug>/article.tsx in English, <slug>/article.fr.tsx in French, <slug>/article.ar.tsx in Arabic, <slug>/article.es.tsx in Spanish. */
export const blogArticles = {
  "browser-bookmarks": { en: browserBookmarks, fr: browserBookmarksFr, ar: browserBookmarksAr, es: browserBookmarksEs },
  "design-reference-library": { en: designReferenceLibrary, fr: designReferenceLibraryFr, ar: designReferenceLibraryAr, es: designReferenceLibraryEs },
  "project-research": { en: projectResearch, fr: projectResearchFr, ar: projectResearchAr, es: projectResearchEs },
  "searchable-screenshots": { en: searchableScreenshots, fr: searchableScreenshotsFr, ar: searchableScreenshotsAr, es: searchableScreenshotsEs },
  "keepall-vs-raindrop": { en: keepallVsRaindrop, fr: keepallVsRaindropFr, ar: keepallVsRaindropAr, es: keepallVsRaindropEs },
  "keepall-vs-mymind": { en: keepallVsMymind, fr: keepallVsMymindFr, ar: keepallVsMymindAr, es: keepallVsMymindEs },
  "local-first-bookmark-manager": { en: localFirstBookmarkManager, fr: localFirstBookmarkManagerFr, ar: localFirstBookmarkManagerAr, es: localFirstBookmarkManagerEs },
} satisfies Record<string, Record<SiteLanguage, BlogArticleContent>>;

export type BlogSlug = keyof typeof blogArticles;
