import type { Metadata } from "next";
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
  return {
    title: "Keepall · Save links, notes, media, and documents",
    description: "A personal library for your links, notes, images, videos, and documents. Save with the Chrome extension, let your AI agent search it, and keep it on your device. Free, with no account.",
    alternates: siteAlternates(lang, "/about"),
    openGraph: {
      type: "website",
      url: sitePath(lang, "/about"),
      siteName: "Keepall",
      title: "Keepall · Save links, notes, media, and documents",
      description: "Keep links, notes, media, and documents in a personal library on your device. Free, with no account or automatic sync.",
      images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Keepall, a personal library for links, notes, images, videos, and documents, with a view of the app" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Keepall · Save links, notes, media, and documents",
      description: "Keep links, notes, media, and documents in a personal library on your device. Free, with no account or automatic sync.",
      images: [{ url: "/twitter-image.png", alt: "Keepall personal library" }],
    },
  };
}

const platforms = [
  { id: "computer", name: "On your computer", browser: "Chrome or Edge", detail: "Open Keepall, choose the install icon in the address bar, then select Install.", icon: ComputerIcon },
  { id: "android", name: "On Android", browser: "Chrome", detail: "Open the browser menu, choose Add to Home screen, then follow the install steps.", icon: AndroidIcon },
  { id: "iphone", name: "On iPhone or iPad", browser: "Safari", detail: "Open Keepall in Safari. Tap Share, then Add to Home Screen. Open the new icon before you start saving.", icon: AppleIcon },
];

function ChromeMark() {
  // eslint-disable-next-line shadcn/no-raw-colors -- Google Chrome's brand colours, not Keepall roles.
  return <svg className="ka-chrome-mark" viewBox="0 0 24 24" aria-hidden="true"><path fill="oklch(0.625730845 0.205841062 29.077253722)" d="M12 0a12 12 0 0 1 10.392 6H12a6 6 0 0 0-5.196 9L1.608 6A12 12 0 0 1 12 0Z" /><path fill="oklch(0.647549305 0.160277201 148.495469399)" d="M1.608 6A12 12 0 0 0 12 24l5.196-9A6 6 0 0 1 6.804 15Z" /><path fill="oklch(0.830437542 0.169810122 83.992721714)" d="M22.392 6A12 12 0 0 1 12 24l5.196-9A6 6 0 0 0 12 6Z" /><circle cx="12" cy="12" r="6" fill="oklch(1 0 0)" /><circle cx="12" cy="12" r="4.5" fill="oklch(0.630386154 0.180027381 259.956004329)" /></svg>;
}

export function AboutPage({ lang }: { lang: SiteLanguage }) {
  const t = getTranslations(lang, "SiteShell");
  const path = (href: string) => sitePath(lang, href);
  return (
    <main className={`ka-page ka-about ${inter.className}`}>
      <a className="ka-skip" href="#main-content">{t("skipToContent")}</a>
      <MarketingHeader lang={lang} floating />
      <div id="main-content">
        <HeroScene preview={<LibraryPreview eager />}>
          <p className="ka-pill">Your personal library</p>
          <HeroHeading />
          <HeroSupportingCopy />
        </HeroScene>
        <section id="collection" className="ka-features ka-wrap" aria-labelledby="collection-title">
          <div className="ka-section-heading"><h2 id="collection-title">See Keepall in use.</h2></div>
          <FeatureGallery panels={[<LibraryPreview key="library" />, <LibraryPreview key="collections" view="collection" />, <LibraryPreview key="tags" view="tags" />, <LibraryPreview key="search" view="search" />]} />
        </section>
        <section className="ka-benefits ka-wrap" aria-labelledby="benefits-title">
          <div className="ka-section-heading"><h2 id="benefits-title">Good finds deserve<br />more than an open tab.</h2></div>
          <FeatureStack>
            <section id="extension" className="ka-feature-card" aria-labelledby="capture-title">
              <div className="ka-card-copy"><div className="ka-extension-brand"><ChromeMark /><p className="ka-eyebrow">Keepall Capture<br />For Google Chrome</p></div><h3 id="capture-title">Found it?<br /><span className="ka-brand-highlight">Keep it.</span></h3><p>Save pages, images, videos, and selected text with their source. Add screenshots, notes, and files from your computer with Alt+K.</p><a href={CHROME_EXTENSION_URL} className="ka-button ka-button-small"><ChromeMark />Add to Chrome <ArrowRightIcon /></a><Link href={path("/help/chrome-capture")} className="ka-card-foot">Set up Capture <ArrowRightIcon /></Link></div>
              <div className="ka-card-scene"><CaptureDemo /></div>
            </section>
            <section className="ka-feature-card ka-organize" aria-labelledby="organize-title">
              <div className="ka-card-copy"><p className="ka-eyebrow">A little order, on your terms</p><h3 id="organize-title">Less digging.<br />More discovering.</h3><p>Use collections, tags, pins, and Unsorted, then search words inside your saves.</p><Link href={path("/help/search")} className="ka-card-foot">Find your saves <ArrowRightIcon /></Link></div>
              <div className="ka-card-scene ka-organize-scene"><SearchDemo /></div>
            </section>
            <section id="your-library" className="ka-feature-card" aria-labelledby="local-title">
              <div className="ka-card-copy"><p className="ka-eyebrow">Personal means yours</p><h3 id="local-title">Your interests.<br />Your device.<br />Your library.</h3><p>Your library stays in this browser, with no account or automatic sync; download backups to protect it.</p><Link href={path("/help/storage-and-backups")} className="ka-card-foot">Back up your library <ArrowRightIcon /></Link></div>
              <div className="ka-card-scene ka-local-scene"><Image className="ka-app-detail" src={backupImage} alt="Keepall settings with Export backup, Import backup, and automatic folder backup controls" sizes="(max-width: 800px) 85vw, 480px" /></div>
            </section>
          </FeatureStack>
        </section>
        <section id="agents" className="ka-agents ka-wrap" aria-labelledby="agents-title">
          <div className="ka-section-heading"><h2 id="agents-title">Your library,<br />ready for your agent.</h2><p>Claude Code, Codex, OpenCode, and other agents can search what you saved and suggest how to organize it. You decide what changes.</p></div>
          <div className="ka-agent-surface">
            <div className="ka-feature-card ka-agent-card">
              <div className="ka-card-copy">
                <p className="ka-eyebrow">Keepall for AI agents</p>
                <h3 id="agent-card-title">Ask your agent.<br />It knows what you saved.</h3>
                <p>It searches your notes, articles, documents, and the text in your images, and it can look at the images themselves.</p>
                <ul className="ka-agent-points">
                  <li><CheckIcon />End-to-end encrypted. Keepall&apos;s relay can&apos;t read it.</li>
                  <li><CheckIcon />Suggestions wait for your review.</li>
                  <li><CheckIcon />Every agent change can be undone.</li>
                </ul>
                <p className="ka-agent-alt">Prefer files? Export any search or selection as a Context Pack for your project.</p>
                <Link href={path("/help/ai-agents")} className="ka-card-foot">Connect an agent <ArrowRightIcon /></Link>
              </div>
              <div className="ka-card-scene ka-agent-scene"><AgentDemo /></div>
            </div>
          </div>
        </section>
        <FeatureBento lang={lang} />
        <section id="install" className="ka-install ka-wrap" aria-labelledby="install-title"><div className="ka-section-heading"><h2 id="install-title">Install Keepall.</h2><p>Open it from your desktop or Home Screen, or keep using your browser.</p></div><nav aria-label="Install Keepall" className="ka-platforms">{platforms.map((platform) => <Link key={platform.id} href={path(`/help/install-keepall#${platform.id}`)}><HugeiconsIcon icon={platform.icon} size={28} strokeWidth={1.5} aria-hidden="true" /><h3>{platform.name}</h3><span className="ka-platform-browser">{platform.browser}</span><p>{platform.detail}</p><span className="ka-platform-action">See the setup guide <ArrowRightIcon /></span></Link>)}</nav><p className="ka-install-note">Your library stays on this device. Storage space and protection depend on your browser, so keep a backup. On iPhone, the Home Screen app has a separate library from Safari. <Link href={path("/help/storage-and-backups#mobile")}>Read about phone storage</Link>.</p></section>
        <section className="ka-faq ka-wrap" aria-labelledby="faq-title"><div><h2 id="faq-title">Common questions.</h2><Link href={path("/help")} className="ka-text-link">Visit the help center <ArrowRightIcon /></Link></div><div className="ka-questions"><details><summary>Is Keepall free?<span aria-hidden="true">+</span></summary><p>Yes. Open your library and start saving. You don&apos;t need an account.</p></details><details><summary>Does my library sync between devices?<span aria-hidden="true">+</span></summary><p>There is no automatic sync. Each browser has its own library. Download a backup from Settings and import it on your other device to move your saves.</p></details><details><summary>Can I write formatted notes?<span aria-hidden="true">+</span></summary><p>Yes. Use Markdown for headings, lists, tables, and code, and attach local images. You can also add a personal note to another save. <Link href={path("/help/notes")}>Read the notes guide</Link>.</p></details><details><summary>Can my AI agent use my library?<span aria-hidden="true">+</span></summary><p>Yes. In Settings, Agents, connect Claude Code, Codex, OpenCode, or another agent. It can search and read your saves and suggest changes, which wait for your review. Messages are end-to-end encrypted, but what the agent reads goes to its AI provider. <Link href={path("/help/ai-agents")}>Use Keepall with AI agents</Link>.</p></details><details><summary>Can I use the extension on my phone?<span aria-hidden="true">+</span></summary><p>Keepall Capture is a Chrome extension for computers. On your phone, open Keepall in your browser or add it to your Home Screen, then save items inside the app.</p></details><details><summary>How safe are my saves on a phone?<span aria-hidden="true">+</span></summary><p>Browser cleanup or clearing site data can erase a local library. Keepall asks for storage protection, but your browser may not grant it. Download a backup after important additions. On iPhone, the Home Screen app and Safari have separate libraries. <Link href={path("/help/storage-and-backups#mobile")}>How phone storage works</Link>.</p></details><details><summary>Will my saved pages work offline?<span aria-hidden="true">+</span></summary><p>Choose Save for offline to keep a readable article copy. Once Keepall is cached, saved articles, notes, documents, and local media work offline. Saving a link alone keeps its address. Original websites and fetching new content need a connection. <Link href={path("/help/saved-articles")}>Saving articles for later</Link>.</p></details></div></section>

      </div>
      <footer className="ka-footer"><FooterWordmark><section className="ka-closing" aria-labelledby="closing-title"><div className="ka-wrap"><LogoIcon className="keepall-logo-link size-28 md:size-40" /><h2 id="closing-title">Keep a little space<br />for your next good find.</h2><Link href="/" className="ka-button">Start your library <ArrowRightIcon /></Link></div></section><div className="ka-wrap ka-footer-top"><Link href={path("/about")} className="ka-brand keepall-logo-link"><LogoIcon className="size-8" />keepall</Link><MarketingFooterLinks lang={lang} path="/about" /></div></FooterWordmark></footer>
    </main>
  );
}
