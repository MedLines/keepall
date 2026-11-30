import type { ReactNode } from "react";
import { getTranslations } from "@/i18n/server";
import { MarketingFooter, MarketingHeader } from "./marketing-navigation";
import type { SiteLanguage } from "./website-routes";
import "./(app)/about/landing.css";
import "./(app)/help/help.css";
import "./website.css";

/**
 * The frame of a text website page (contact, privacy, blog index, changelog) in one language. Its
 * client components render `lang` too. See docs/interface-conventions.md, "Website pages".
 */
export function WebsitePage({
  lang,
  path,
  title,
  eyebrow,
  description,
  children,
}: {
  lang: SiteLanguage;
  /** The page's English path, such as "/contact". */
  path: string;
  title: string;
  eyebrow: string;
  description: ReactNode;
  children: ReactNode;
}) {
  const t = getTranslations(lang, "SiteShell");
  return (
    <div className="ka-page kh-page">
      <a href="#website-content" className="ka-skip">{t("skipToContent")}</a>
      <MarketingHeader lang={lang} floating />
      <main id="website-content" className="ka-wrap kh-main">
        <article className="kh-article kw-article">
          <header className="kh-article-heading">
            <span className="ka-pill">{eyebrow}</span>
            <h1>{title}</h1>
            <p>{description}</p>
          </header>
          <div className="kh-article-body kw-body">{children}</div>
        </article>
      </main>
      <MarketingFooter lang={lang} path={path} />
    </div>
  );
}
