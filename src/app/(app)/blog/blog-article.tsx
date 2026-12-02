import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ScrollPanel } from "@/components/ui/primitives/scroll-panel";
import { getTranslations } from "@/i18n/server";
import { MarketingFooter, MarketingHeader } from "../../marketing-navigation";
import { websitePageMetadata } from "../../website-metadata";
import { sitePath, sitePathFor, type SiteLanguage, type SitePath } from "../../website-routes";
import { blogArticles, type BlogSlug } from "./articles";
import "../about/landing.css";
import "../help/help.css";
import "../../website.css";

type ArticleContents = { href: string; label: string }[];

/**
 * One blog article in one language: `article.tsx` beside the route holds English, `article.fr.tsx`
 * French, both typed with this, and ./articles.ts maps them. `body` links to other website pages
 * with path("/help/…"), English paths that the page turns into its own language's.
 */
export type BlogArticleContent = {
  title: string;
  description: string;
  eyebrow: string;
  readTime: string;
  contents: ArticleContents;
  body: (path: SitePath) => ReactNode;
};

function ContentsLinks({ contents }: { contents: ArticleContents }) {
  return (
    <ul className="kb-contents-links">
      {contents.map(({ href, label }) => (
        <li key={href}><a href={href}>{label}</a></li>
      ))}
    </ul>
  );
}

export function BlogArticle({
  lang,
  path,
  title,
  eyebrow,
  description,
  readTime,
  contents,
  children,
}: {
  lang: SiteLanguage;
  path: string;
  title: string;
  eyebrow: string;
  description: string;
  readTime: string;
  contents: ArticleContents;
  children: ReactNode;
}) {
  const t = getTranslations(lang, "SiteShell");
  const tArticle = getTranslations(lang, "SiteBlogArticle");
  return (
    <div className="ka-page kh-page kb-article-page">
      <a href="#website-content" className="ka-skip">{t("skipToContent")}</a>
      <MarketingHeader lang={lang} floating />
      <main className="ka-wrap kh-main">
        <div className="kb-article-grid">
          <aside className="kb-sidebar" aria-label={tArticle("navigation")}>
            <ScrollPanel className="flex min-h-0 flex-1 flex-col" viewportClassName="min-h-0 flex-1" contentClassName="p-1.5" viewportProps={{ tabIndex: -1 }}>
            <div className="kb-sidebar-meta">
              <Link href={sitePath(lang, "/blog")} className="kb-all-articles">{tArticle("allArticles")}</Link>
              <span className="kb-read-time">{readTime}</span>
            </div>
            <nav className="kb-desktop-contents" aria-label={tArticle("contents")}>
              <p className="kb-contents-label">{tArticle("contents")}</p>
              <ContentsLinks contents={contents} />
            </nav>
            <details className="kb-mobile-contents">
              <summary>{tArticle("contents")}</summary>
              <nav aria-label={tArticle("contents")}>
                <ContentsLinks contents={contents} />
              </nav>
            </details>
            </ScrollPanel>
          </aside>
          <article id="website-content" className="kh-article kb-editorial-article">
            <header className="kh-article-heading kb-editorial-heading">
              <span className="kb-category">{eyebrow}</span>
              <h1>{title}</h1>
              <p>{description}</p>
            </header>
            <div className="kh-article-body kw-body kb-editorial-body">{children}</div>
          </article>
        </div>
      </main>
      <MarketingFooter lang={lang} path={path} />
    </div>
  );
}

/** A blog article's route: /blog/<slug> and /fr/blog/<slug> each render this with their language. */
export function BlogArticlePage({ lang, slug }: { lang: SiteLanguage; slug: BlogSlug }) {
  const { body, ...article } = blogArticles[slug][lang];
  return <BlogArticle lang={lang} path={`/blog/${slug}`} {...article}>{body(sitePathFor(lang))}</BlogArticle>;
}

export function blogArticleMetadata(lang: SiteLanguage, slug: BlogSlug): Metadata {
  const { title, description } = blogArticles[slug][lang];
  const path = `/blog/${slug}`;
  return {
    title: { absolute: `${title} · Keepall` },
    description,
    ...websitePageMetadata(lang, path, { title, description, type: "article" }),
  };
}
