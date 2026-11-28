import Link from "next/link";
import { getTranslations } from "@/i18n/server";
import { ArrowRightIcon, LogoIcon } from "./shell-icons";
import { CHROME_EXTENSION_URL } from "./help/guides";
import { SITE_LANGUAGE_NAMES, SITE_LANGUAGES, sitePath, type SiteLanguage } from "./website-routes";
import "./marketing-footer.css";
import "./marketing-controls.css";

export function MarketingHeader({ lang, help = false, floating = false }: { lang: SiteLanguage; help?: boolean; floating?: boolean }) {
  const t = getTranslations(lang, "SiteShell");
  const path = (href: string) => sitePath(lang, href);
  return <header className={`ka-header${floating ? " ka-header-floating" : ""}`}><div className="ka-wrap ka-header-inner">
    <Link href={path("/about")} className="ka-brand keepall-logo-link" aria-label={t("homeLabel")}><LogoIcon className="size-8" /><span className="ka-header-brand-name">keepall</span></Link>
    <nav aria-label={t("mainNavigation")}><Link href={path("/about#collection")}>{t("features")}</Link><Link href={path("/about#extension")}>{t("extension")}</Link><Link href={path("/about#install")}>{t("install")}</Link><Link href={path("/help")} aria-current={help ? "page" : undefined}>{t("help")}</Link><Link href={path("/blog")}>{t("blog")}</Link><Link href={path("/contact")}>{t("contact")}</Link></nav>
    <div className="ka-header-actions"><Link href="/" className="ka-header-open" aria-label={t("openAppLabel")}>{t.rich("openApp", { app: (chunks) => <span className="ka-header-app-name">{chunks}</span> })} <ArrowRightIcon /></Link></div>
  </div></header>;
}

/** `path` is the current page's English path, for the link to its other language versions. */
export function MarketingFooterLinks({ lang, path: pagePath }: { lang: SiteLanguage; path: string }) {
  const t = getTranslations(lang, "SiteShell");
  const path = (href: string) => sitePath(lang, href);
  return <nav aria-label={t("footerNavigation")}>
    <Link href={path("/about")}>{t("about")}</Link><Link href={path("/help")}>{t("help")}</Link><Link href={path("/blog")}>{t("blog")}</Link><Link href={path("/changelog")}>{t("changelog")}</Link><Link href={path("/privacy")}>{t("privacy")}</Link><Link href={path("/contact")}>{t("contact")}</Link><Link href={path("/help/storage-and-backups")}>{t("storageAndBackups")}</Link><Link href={path("/extension-privacy")}>{t("extensionPrivacy")}</Link><a href={CHROME_EXTENSION_URL}>{t("chromeExtension")}</a>{SITE_LANGUAGES.filter((other) => other !== lang).map((other) => <Link key={other} href={sitePath(other, pagePath)} hrefLang={other} lang={other}>{SITE_LANGUAGE_NAMES[other]}</Link>)}
  </nav>;
}

export function MarketingFooter({ lang, path }: { lang: SiteLanguage; path: string }) {
  const t = getTranslations(lang, "SiteShell");
  return <footer className="ka-wrap km-footer">
    <div className="km-footer-brand">
      <Link href={sitePath(lang, "/about")} className="ka-brand keepall-logo-link"><LogoIcon className="size-8" /><span>keepall</span></Link>
      <p>{t("footerTagline")}</p>
    </div>
    <MarketingFooterLinks lang={lang} path={path} />
  </footer>;
}
