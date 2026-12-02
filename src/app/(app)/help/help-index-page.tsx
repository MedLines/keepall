import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/ui/primitives/icons";
import { websitePageMetadata } from "../../website-metadata";
import { sitePath, type SiteLanguage } from "../../website-routes";
import { getGuide, guidesFor } from "./content";
import { guideGroups } from "./guides";
import { HelpShell } from "./help-shell";
import { InstallVisual } from "./guide-visual";
import capturePoster from "../../../../public/marketing/capture-text-poster.webp";
import tagsScreenshot from "../../../../public/marketing/app-tags.webp";
import importScreenshot from "../../../../public/help/import-settings.webp";
import backupScreenshot from "../../../../public/help/backup-settings.webp";
import saveScreenshot from "../../../../public/help/save-panel.webp";
import articleScreenshot from "../../../../public/marketing/app-article-reader.webp";
import pdfScreenshot from "../../../../public/marketing/app-pdf-reader.webp";
import previewScreenshot from "../../../../public/marketing/app-preview-document.webp";
import noteScreenshot from "../../../../public/help/note-editor.webp";
import searchScreenshot from "../../../../public/marketing/app-search-files.webp";
import imageToolsScreenshot from "../../../../public/marketing/app-image-tools.webp";
import agentsScreenshot from "../../../../public/help/agents-settings.webp";

/** /help and /fr/help. The route files only pick the language. */
export function helpIndexMetadata(lang: SiteLanguage): Metadata {
  const t = getTranslations(lang, "SiteHelp");
  const title = t("metaTitle");
  const description = t("metaDescription");
  return { title, description, ...websitePageMetadata(lang, "/help", { title, description }) };
}

const thumbnails: Record<string, StaticImageData> = {
  "getting-started": saveScreenshot,
  "saved-articles": articleScreenshot,
  "chrome-capture": capturePoster,
  "collections-and-tags": tagsScreenshot,
  "images-and-videos": imageToolsScreenshot,
  import: importScreenshot,
  "storage-and-backups": backupScreenshot,
  offline: articleScreenshot,
  search: searchScreenshot,
  documents: pdfScreenshot,
  preview: previewScreenshot,
  notes: noteScreenshot,
  "ai-agents": agentsScreenshot,
};

export function HelpIndexPage({ lang }: { lang: SiteLanguage }) {
  const t = getTranslations(lang, "SiteHelp");
  const guides = guidesFor(lang);
  const path = (href: string) => sitePath(lang, href);
  return <HelpShell lang={lang} path="/help">
    <section className="kh-intro"><p className="ka-pill">{t("pill")}</p><h1>{t.rich("title", { br: () => <br />, accent: (chunks) => <span>{chunks}</span> })}</h1><p>{t("intro")}</p></section>
    <nav className="kh-start" aria-label={t("quickStart")}>
      <Link href={path("/help/install-keepall#computer")} className="kh-start-card"><InstallVisual lang={lang} compact /><div className="kh-start-copy"><span className="kh-eyebrow">{t("installEyebrow")}</span><h2>{t("installTitle")}</h2><p>{t("installBody")}</p><span className="kh-card-action">{t("installAction")} <ArrowRightIcon /></span></div></Link>
      <Link href={path("/help/chrome-capture#install")} className="kh-start-card"><div className="kh-extension-preview"><Image src={capturePoster} alt={t("chromeImageAlt")} width={1080} height={1040} sizes="(max-width: 650px) 90vw, 520px" /></div><div className="kh-start-copy"><span className="kh-eyebrow">{t("chromeEyebrow")}</span><h2>{t("chromeTitle")}</h2><p>{t("chromeBody")}</p><span className="kh-card-action">{t("chromeAction")} <ArrowRightIcon /></span></div></Link>
    </nav>
    <section aria-labelledby="guides-title">
      <div className="kh-list-heading"><h2 id="guides-title">{t("guidesTitle")}</h2><span>{t("guidesCount", { count: guides.length })}</span></div>
      <nav className="kh-group-nav" aria-label={t("topics")}>{guideGroups.map(group => <a key={group.id} href={`#${group.id}`}>{t(`groups.${group.id}`)}</a>)}</nav>
      {guideGroups.map(group => <section className="kh-guide-group" key={group.id} id={group.id} aria-labelledby={`${group.id}-title`}>
        <h3 id={`${group.id}-title`} className="kh-group-title">{t(`groups.${group.id}`)}</h3>
        {group.slugs.map((slug, index) => {
          const guide = getGuide(lang, slug)!;
          return <Link key={guide.slug} href={path(`/help/${guide.slug}`)} className="kh-guide-row"><span className="kh-guide-number">{String(index + 1).padStart(2, "0")}</span><div className="kh-guide-copy"><span className="kh-eyebrow">{guide.category} · {guide.minutes}</span><h4>{guide.title}</h4><p>{guide.summary}</p></div><div className="kh-guide-thumbnail">{slug === "install-keepall" ? <InstallVisual lang={lang} compact /> : <Image src={thumbnails[slug]} alt="" sizes="140px" />}</div><ArrowRightIcon /></Link>;
        })}
        {group.id === "read-and-explore" && <nav className="kh-topic-links" aria-label={t("mediaTopics")}><span className="kh-eyebrow">{t("mediaEyebrow")}</span><Link href={path("/help/images-and-videos#palette")}>{t("mediaPalette")} <ArrowRightIcon /></Link><Link href={path("/help/images-and-videos#image-text")}>{t("mediaReadText")} <ArrowRightIcon /></Link><Link href={path("/help/images-and-videos#videos")}>{t("mediaVideos")} <ArrowRightIcon /></Link></nav>}
      </section>)}
    </section>
    <aside className="kh-contact"><div><span className="ka-pill">{t("contactPill")}</span><h2>{t("contactTitle")}</h2><p>{t("contactBody")}</p></div><Link href={path("/contact")} className="ka-button">{t("contact")} <ArrowRightIcon /></Link></aside>
  </HelpShell>;
}
