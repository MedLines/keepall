import type { Metadata } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import Link from "next/link";
import Image from "next/image";
import { SearchDemo } from "./search-demo";
import backupImage from "../../../public/marketing/app-backup.webp";
import { HugeiconsIcon } from "@hugeicons/react";
import { AndroidIcon, AppleIcon, ComputerIcon } from "@hugeicons/core-free-icons";
import { ArrowRightIcon, CheckIcon, LogoIcon } from "../shell-icons";
import { AgentDemo } from "./agent-demo";
import { LibraryPreview } from "./library-preview";
import { CaptureDemo } from "./capture-demo";
import { CHROME_EXTENSION_URL } from "../help/guides";
import { FeatureBento } from "./feature-bento";
import { MarketingFooterLinks, MarketingHeader } from "../marketing-navigation";
import { getTranslations } from "@/i18n/server";
import { siteAlternates } from "../website-metadata";
import { sitePath, type SiteLanguage } from "../website-routes";
import { FooterWordmark } from "./footer-wordmark";
import { HeroHeading } from "./hero-heading";
import { HeroSupportingCopy } from "./hero-supporting-copy";
import { FeatureGallery, FeatureStack, HeroScene } from "./scroll-scenes";
import "./landing.css";

const inter = localFont({
  src: "../../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  weight: "100 900",
  display: "optional",
});

/** /about and /fr/about. The route files only pick the language. */
export function aboutMetadata(lang: SiteLanguage): Metadata {
  const t = getTranslations(lang, "SiteAbout");
  const title = t("metaTitle");
  const socialDescription = t("socialDescription");
  return {
    title,
    description: t("metaDescription"),
    alternates: siteAlternates(lang, "/about"),
    openGraph: {
      type: "website",
      url: sitePath(lang, "/about"),
      siteName: "Keepall",
      title,
      description: socialDescription,
      images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: t("openGraphImageAlt") }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: socialDescription,
      images: [{ url: "/twitter-image.png", alt: t("twitterImageAlt") }],
    },
  };
}

const platforms = [
  { id: "computer", icon: ComputerIcon },
  { id: "android", icon: AndroidIcon },
  { id: "iphone", icon: AppleIcon },
] as const;

const FAQ = ["free", "sync", "notes", "agents", "phone", "phoneStorage", "offline"] as const;
const FAQ_LINKS: Partial<Record<(typeof FAQ)[number], string>> = {
  notes: "/help/notes",
  agents: "/help/ai-agents",
  phoneStorage: "/help/storage-and-backups#mobile",
  offline: "/help/saved-articles",
};

const lineBreak = () => <br />;

function ChromeMark() {
  // eslint-disable-next-line shadcn/no-raw-colors -- Google Chrome's brand colours, not Keepall roles.
  return <svg className="ka-chrome-mark" viewBox="0 0 24 24" aria-hidden="true"><path fill="oklch(0.625730845 0.205841062 29.077253722)" d="M12 0a12 12 0 0 1 10.392 6H12a6 6 0 0 0-5.196 9L1.608 6A12 12 0 0 1 12 0Z" /><path fill="oklch(0.647549305 0.160277201 148.495469399)" d="M1.608 6A12 12 0 0 0 12 24l5.196-9A6 6 0 0 1 6.804 15Z" /><path fill="oklch(0.830437542 0.169810122 83.992721714)" d="M22.392 6A12 12 0 0 1 12 24l5.196-9A6 6 0 0 0 12 6Z" /><circle cx="12" cy="12" r="6" fill="oklch(1 0 0)" /><circle cx="12" cy="12" r="4.5" fill="oklch(0.630386154 0.180027381 259.956004329)" /></svg>;
}

export function AboutPage({ lang }: { lang: SiteLanguage }) {
  const shell = getTranslations(lang, "SiteShell");
  const t = getTranslations(lang, "SiteAbout");
  const path = (href: string) => sitePath(lang, href);
  const highlight = (chunks: ReactNode) => <span className="ka-brand-highlight">{chunks}</span>;
  return (
    <main className={`ka-page ka-about ${inter.className}`}>
      <a className="ka-skip" href="#main-content">{shell("skipToContent")}</a>
      <MarketingHeader lang={lang} floating />
      <div id="main-content">
        <HeroScene preview={<LibraryPreview lang={lang} eager />}>
          <p className="ka-pill">{t("heroPill")}</p>
          <HeroHeading />
          <HeroSupportingCopy lang={lang} />
        </HeroScene>
        <section id="collection" className="ka-features ka-wrap" aria-labelledby="collection-title">
          <div className="ka-section-heading"><h2 id="collection-title">{t("galleryTitle")}</h2></div>
          <FeatureGallery panels={[<LibraryPreview key="library" lang={lang} />, <LibraryPreview key="collections" lang={lang} view="collection" />, <LibraryPreview key="tags" lang={lang} view="tags" />, <LibraryPreview key="search" lang={lang} view="search" />]} />
        </section>
        <section className="ka-benefits ka-wrap" aria-labelledby="benefits-title">
          <div className="ka-section-heading"><h2 id="benefits-title">{t.rich("benefitsTitle", { br: lineBreak })}</h2></div>
          <FeatureStack>
            <section id="extension" className="ka-feature-card" aria-labelledby="capture-title">
              <div className="ka-card-copy"><div className="ka-extension-brand"><ChromeMark /><p className="ka-eyebrow">{t.rich("captureEyebrow", { br: lineBreak })}</p></div><h3 id="capture-title">{t.rich("captureTitle", { br: lineBreak, highlight })}</h3><p>{t("captureBody")}</p><a href={CHROME_EXTENSION_URL} className="ka-button ka-button-small"><ChromeMark />{t("addToChrome")} <ArrowRightIcon /></a><Link href={path("/help/chrome-capture")} className="ka-card-foot">{t("setUpCapture")} <ArrowRightIcon /></Link></div>
              <div className="ka-card-scene"><CaptureDemo /></div>
            </section>
            <section className="ka-feature-card ka-organize" aria-labelledby="organize-title">
              <div className="ka-card-copy"><p className="ka-eyebrow">{t("organizeEyebrow")}</p><h3 id="organize-title">{t.rich("organizeTitle", { br: lineBreak })}</h3><p>{t("organizeBody")}</p><Link href={path("/help/search")} className="ka-card-foot">{t("findSaves")} <ArrowRightIcon /></Link></div>
              <div className="ka-card-scene ka-organize-scene"><SearchDemo /></div>
            </section>
            <section id="your-library" className="ka-feature-card" aria-labelledby="local-title">
              <div className="ka-card-copy"><p className="ka-eyebrow">{t("localEyebrow")}</p><h3 id="local-title">{t.rich("localTitle", { br: lineBreak })}</h3><p>{t("localBody")}</p><Link href={path("/help/storage-and-backups")} className="ka-card-foot">{t("backUpLibrary")} <ArrowRightIcon /></Link></div>
              <div className="ka-card-scene ka-local-scene"><Image className="ka-app-detail" src={backupImage} alt={t("backupImageAlt")} sizes="(max-width: 800px) 85vw, 480px" /></div>
            </section>
          </FeatureStack>
        </section>
        <section id="agents" className="ka-agents ka-wrap" aria-labelledby="agents-title">
          <div className="ka-section-heading"><h2 id="agents-title">{t.rich("agentsTitle", { br: lineBreak })}</h2><p>{t("agentsIntro")}</p></div>
          <div className="ka-agent-surface">
            <div className="ka-feature-card ka-agent-card">
              <div className="ka-card-copy">
                <p className="ka-eyebrow">{t("agentEyebrow")}</p>
                <h3 id="agent-card-title">{t.rich("agentTitle", { br: lineBreak })}</h3>
                <p>{t("agentBody")}</p>
                <ul className="ka-agent-points">
                  <li><CheckIcon />{t("agentEncrypted")}</li>
                  <li><CheckIcon />{t("agentReview")}</li>
                  <li><CheckIcon />{t("agentUndo")}</li>
                </ul>
                <p className="ka-agent-alt">{t("agentFiles")}</p>
                <Link href={path("/help/ai-agents")} className="ka-card-foot">{t("connectAgent")} <ArrowRightIcon /></Link>
              </div>
              <div className="ka-card-scene ka-agent-scene"><AgentDemo /></div>
            </div>
          </div>
        </section>
        <FeatureBento lang={lang} />
        <section id="install" className="ka-install ka-wrap" aria-labelledby="install-title"><div className="ka-section-heading"><h2 id="install-title">{t("installTitle")}</h2><p>{t("installIntro")}</p></div><nav aria-label={t("installNavigation")} className="ka-platforms">{platforms.map((platform) => <Link key={platform.id} href={path(`/help/install-keepall#${platform.id}`)}><HugeiconsIcon icon={platform.icon} size={28} strokeWidth={1.5} aria-hidden="true" /><h3>{t(`platforms.${platform.id}.name`)}</h3><span className="ka-platform-browser">{t(`platforms.${platform.id}.browser`)}</span><p>{t(`platforms.${platform.id}.detail`)}</p><span className="ka-platform-action">{t("setupGuide")} <ArrowRightIcon /></span></Link>)}</nav><p className="ka-install-note">{t.rich("installNote", { link: (chunks) => <Link href={path("/help/storage-and-backups#mobile")}>{chunks}</Link> })}</p></section>
        <section className="ka-faq ka-wrap" aria-labelledby="faq-title"><div><h2 id="faq-title">{t("faqTitle")}</h2><Link href={path("/help")} className="ka-text-link">{t("helpCenter")} <ArrowRightIcon /></Link></div><div className="ka-questions">{FAQ.map((id) => {
          const href = FAQ_LINKS[id];
          return <details key={id}><summary>{t(`faq.${id}.question`)}<span aria-hidden="true">+</span></summary><p>{t.rich(`faq.${id}.answer`, { link: (chunks) => href ? <Link href={path(href)}>{chunks}</Link> : chunks })}</p></details>;
        })}</div></section>

      </div>
      <footer className="ka-footer"><FooterWordmark><section className="ka-closing" aria-labelledby="closing-title"><div className="ka-wrap"><LogoIcon className="keepall-logo-link size-28 md:size-40" /><h2 id="closing-title">{t.rich("closingTitle", { br: lineBreak })}</h2><Link href="/" className="ka-button">{t("startLibrary")} <ArrowRightIcon /></Link></div></section><div className="ka-wrap ka-footer-top"><Link href={path("/about")} className="ka-brand keepall-logo-link"><LogoIcon className="size-8" />keepall</Link><MarketingFooterLinks lang={lang} path="/about" /></div></FooterWordmark></footer>
    </main>
  );
}
