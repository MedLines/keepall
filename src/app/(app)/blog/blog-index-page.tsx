import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import designReferenceThumbnail from "../../../../public/blog/design-reference-library.webp";
import browserBookmarksThumbnail from "../../../../public/blog/browser-bookmarks.webp";
import researchThumbnail from "../../../../public/marketing/app-pdf-reader-detail.webp";
import screenshotThumbnail from "../../../../public/marketing/app-image-tools-detail.webp";
import libraryThumbnail from "../../../../public/marketing/app-library.webp";
import searchThumbnail from "../../../../public/marketing/app-search-files.webp";
import backupThumbnail from "../../../../public/marketing/app-backup.webp";
import collectionThumbnail from "../../../../public/marketing/app-collection.webp";
import imageToolsThumbnail from "../../../../public/marketing/app-image-tools.webp";
import collectionsOverviewThumbnail from "../../../../public/marketing/app-collections-overview.webp";
import { getTranslations } from "@/i18n/server";
import { ArrowRightIcon } from "@/components/ui/primitives/icons";
import { WebsitePage } from "../../website-page";
import { websitePageMetadata } from "../../website-metadata";
import { sitePath, type SiteLanguage } from "../../website-routes";
import { blogArticles, type BlogSlug } from "./articles";

/** /blog and /fr/blog. The route files only pick the language. */
export function blogIndexMetadata(lang: SiteLanguage): Metadata {
  const t = getTranslations(lang, "SiteBlog");
  const title = t("metaTitle");
  const shareDescription = t("shareDescription");
  return {
    title: { absolute: title },
    description: t("metaDescription"),
    ...websitePageMetadata(lang, "/blog", { title, description: shareDescription }),
  };
}

export function BlogIndexPage({ lang }: { lang: SiteLanguage }) {
  const t = getTranslations(lang, "SiteBlog");
  const path = (href: string) => sitePath(lang, href);
  const meta = (slug: BlogSlug) => {
    const { eyebrow, readTime } = blogArticles[slug][lang];
    return t("postMeta", { category: eyebrow, readTime });
  };
  const title = (slug: BlogSlug) => blogArticles[slug][lang].title;
  return (
    <WebsitePage lang={lang} path="/blog" eyebrow={t("eyebrow")} title={t("title")} description={t("description")}>
      <ul className="kb-post-list" aria-label={t("postsLabel")}>
        <li>
          <Link href={path("/blog/design-reference-library")} className="kb-post-link" aria-labelledby="design-reference-title">
            <div className="kb-post-thumbnail">
              <Image src={designReferenceThumbnail} alt="" sizes="(max-width: 580px) calc(100vw - 40px), (max-width: 680px) calc(100vw - 64px), 300px" loading="eager" />
            </div>
            <div className="kb-post-copy">
              <span className="kb-post-meta">{meta("design-reference-library")}</span>
              <h2 id="design-reference-title">{title("design-reference-library")}</h2>
              <p>{t("posts.design-reference-library.summary")}</p>
              <span className="kb-read">{t("posts.design-reference-library.read")} <ArrowRightIcon /></span>
            </div>
          </Link>
        </li>
        <li>
          <Link href={path("/blog/browser-bookmarks")} className="kb-post-link" aria-labelledby="browser-bookmarks-title">
            <div className="kb-post-thumbnail">
              <Image src={browserBookmarksThumbnail} alt="" sizes="(max-width: 580px) calc(100vw - 40px), (max-width: 680px) calc(100vw - 64px), 300px" />
            </div>
            <div className="kb-post-copy">
              <span className="kb-post-meta">{meta("browser-bookmarks")}</span>
              <h2 id="browser-bookmarks-title">{title("browser-bookmarks")}</h2>
              <p>{t("posts.browser-bookmarks.summary")}</p>
              <span className="kb-read">{t("posts.browser-bookmarks.read")} <ArrowRightIcon /></span>
            </div>
          </Link>
        </li>
        <li>
          <Link href={path("/blog/project-research")} className="kb-post-link" aria-labelledby="project-research-title">
            <div className="kb-post-thumbnail kb-post-thumbnail-detail kb-post-thumbnail-research" aria-hidden="true">
              <span>{t("researchThumbnail")}</span>
              <div><Image src={researchThumbnail} alt="" sizes="(max-width: 680px) calc(100vw - 104px), 260px" /></div>
            </div>
            <div className="kb-post-copy">
              <span className="kb-post-meta">{meta("project-research")}</span>
              <h2 id="project-research-title">{title("project-research")}</h2>
              <p>{t("posts.project-research.summary")}</p>
              <span className="kb-read">{t("posts.project-research.read")} <ArrowRightIcon /></span>
            </div>
          </Link>
        </li>
        <li>
          <Link href={path("/blog/searchable-screenshots")} className="kb-post-link" aria-labelledby="searchable-screenshots-title">
            <div className="kb-post-thumbnail kb-post-thumbnail-detail kb-post-thumbnail-tools" aria-hidden="true">
              <span>{t("toolsThumbnail")}</span>
              <div><Image src={screenshotThumbnail} alt="" sizes="(max-width: 680px) calc(100vw - 104px), 260px" /></div>
            </div>
            <div className="kb-post-copy">
              <span className="kb-post-meta">{meta("searchable-screenshots")}</span>
              <h2 id="searchable-screenshots-title">{title("searchable-screenshots")}</h2>
              <p>{t("posts.searchable-screenshots.summary")}</p>
              <span className="kb-read">{t("posts.searchable-screenshots.read")} <ArrowRightIcon /></span>
            </div>
          </Link>
        </li>
        <li>
          <Link href={path("/blog/local-first-bookmark-manager")} className="kb-post-link" aria-labelledby="local-first-bookmark-manager-title">
            <div className="kb-post-thumbnail kb-post-thumbnail-detail" aria-hidden="true">
              <span>{t("localThumbnail")}</span>
              <div><Image src={backupThumbnail} alt="" sizes="(max-width: 680px) calc(100vw - 104px), 260px" /></div>
            </div>
            <div className="kb-post-copy">
              <span className="kb-post-meta">{meta("local-first-bookmark-manager")}</span>
              <h2 id="local-first-bookmark-manager-title">{title("local-first-bookmark-manager")}</h2>
              <p>{t("posts.local-first-bookmark-manager.summary")}</p>
              <span className="kb-read">{t("posts.local-first-bookmark-manager.read")} <ArrowRightIcon /></span>
            </div>
          </Link>
        </li>
        <li>
          <Link href={path("/blog/keepall-vs-raindrop")} className="kb-post-link" aria-labelledby="keepall-vs-raindrop-title">
            <div className="kb-post-thumbnail kb-post-thumbnail-detail" aria-hidden="true">
              <span>{t("comparisonThumbnail")}</span>
              <div><Image src={libraryThumbnail} alt="" sizes="(max-width: 680px) calc(100vw - 104px), 260px" /></div>
            </div>
            <div className="kb-post-copy">
              <span className="kb-post-meta">{meta("keepall-vs-raindrop")}</span>
              <h2 id="keepall-vs-raindrop-title">{title("keepall-vs-raindrop")}</h2>
              <p>{t("posts.keepall-vs-raindrop.summary")}</p>
              <span className="kb-read">{t("posts.keepall-vs-raindrop.read")} <ArrowRightIcon /></span>
            </div>
          </Link>
        </li>
        <li>
          <Link href={path("/blog/keepall-vs-mymind")} className="kb-post-link" aria-labelledby="keepall-vs-mymind-title">
            <div className="kb-post-thumbnail kb-post-thumbnail-detail" aria-hidden="true">
              <span>{t("comparisonThumbnail")}</span>
              <div><Image src={searchThumbnail} alt="" sizes="(max-width: 680px) calc(100vw - 104px), 260px" /></div>
            </div>
            <div className="kb-post-copy">
              <span className="kb-post-meta">{meta("keepall-vs-mymind")}</span>
              <h2 id="keepall-vs-mymind-title">{title("keepall-vs-mymind")}</h2>
              <p>{t("posts.keepall-vs-mymind.summary")}</p>
              <span className="kb-read">{t("posts.keepall-vs-mymind.read")} <ArrowRightIcon /></span>
            </div>
          </Link>
        </li>
        <li>
          <Link href={path("/blog/keepall-vs-are-na")} className="kb-post-link" aria-labelledby="keepall-vs-are-na-title">
            <div className="kb-post-thumbnail kb-post-thumbnail-detail" aria-hidden="true">
              <span>{t("comparisonThumbnail")}</span>
              <div><Image src={collectionThumbnail} alt="" sizes="(max-width: 680px) calc(100vw - 104px), 260px" /></div>
            </div>
            <div className="kb-post-copy">
              <span className="kb-post-meta">{meta("keepall-vs-are-na")}</span>
              <h2 id="keepall-vs-are-na-title">{title("keepall-vs-are-na")}</h2>
              <p>{t("posts.keepall-vs-are-na.summary")}</p>
              <span className="kb-read">{t("posts.keepall-vs-are-na.read")} <ArrowRightIcon /></span>
            </div>
          </Link>
        </li>
        <li>
          <Link href={path("/blog/keepall-vs-eagle")} className="kb-post-link" aria-labelledby="keepall-vs-eagle-title">
            <div className="kb-post-thumbnail kb-post-thumbnail-detail" aria-hidden="true">
              <span>{t("comparisonThumbnail")}</span>
              <div><Image src={imageToolsThumbnail} alt="" sizes="(max-width: 680px) calc(100vw - 104px), 260px" /></div>
            </div>
            <div className="kb-post-copy">
              <span className="kb-post-meta">{meta("keepall-vs-eagle")}</span>
              <h2 id="keepall-vs-eagle-title">{title("keepall-vs-eagle")}</h2>
              <p>{t("posts.keepall-vs-eagle.summary")}</p>
              <span className="kb-read">{t("posts.keepall-vs-eagle.read")} <ArrowRightIcon /></span>
            </div>
          </Link>
        </li>
        <li>
          <Link href={path("/blog/keepall-vs-milanote")} className="kb-post-link" aria-labelledby="keepall-vs-milanote-title">
            <div className="kb-post-thumbnail kb-post-thumbnail-detail" aria-hidden="true">
              <span>{t("comparisonThumbnail")}</span>
              <div><Image src={collectionsOverviewThumbnail} alt="" sizes="(max-width: 680px) calc(100vw - 104px), 260px" /></div>
            </div>
            <div className="kb-post-copy">
              <span className="kb-post-meta">{meta("keepall-vs-milanote")}</span>
              <h2 id="keepall-vs-milanote-title">{title("keepall-vs-milanote")}</h2>
              <p>{t("posts.keepall-vs-milanote.summary")}</p>
              <span className="kb-read">{t("posts.keepall-vs-milanote.read")} <ArrowRightIcon /></span>
            </div>
          </Link>
        </li>
      </ul>
      <section>
        <h2>{t("helpTitle")}</h2>
        <p>{t.rich("helpBody", { help: (chunks) => <Link href={path("/help")}>{chunks}</Link> })}</p>
      </section>
    </WebsitePage>
  );
}
