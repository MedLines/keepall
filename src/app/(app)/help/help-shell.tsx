import type { ReactNode } from "react";
import { getTranslations } from "@/i18n/server";
import { MarketingFooter, MarketingHeader } from "../../marketing-navigation";
import type { SiteLanguage } from "../../website-routes";
import "../about/landing.css";
import "./help.css";

/**
 * The frame of /help and each guide in one language. Each page renders it (rather than a layout)
 * because the footer links to the page's other languages, so it needs the page's English `path`.
 */
export function HelpShell({ lang, path, children }: { lang: SiteLanguage; path: string; children: ReactNode }) {
  const t = getTranslations(lang, "SiteShell");
  return <div className="ka-page kh-page">
    <a href="#help-content" className="ka-skip">{t("skipToContent")}</a>
    <MarketingHeader lang={lang} help floating />
    <main id="help-content" className="ka-wrap kh-main">{children}</main>
    <MarketingFooter lang={lang} path={path} />
  </div>;
}
