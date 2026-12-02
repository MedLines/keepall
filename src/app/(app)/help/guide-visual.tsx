import Image from "next/image";
import { HugeiconsIcon } from "@hugeicons/react";
import { ComputerIcon, ComputerArrowDownIcon, MoreVerticalIcon, Share08Icon, SmartPhone01Icon, WifiOff01Icon } from "@hugeicons/core-free-icons";
import { getTranslations } from "@/i18n/server";
import type { SiteLanguage } from "../../website-routes";
import { ArrowRightIcon, BackupIcon, ImageIcon, LinkIcon, LogoIcon, NoteIcon, TextFileIcon, VideoIcon } from "@/components/ui/primitives/icons";

export type GuideVisual =
  | { kind: "image"; src: string; width: number; height: number; alt: string; caption: string; portrait?: boolean }
  | { kind: "video"; src: string; poster: string; caption: string }
  | { kind: "install"; platform: "computer" | "android" | "iphone" }
  | { kind: "offline" | "transfer" };

/** Literals the illustrations show as they are in every language. */
const PRODUCT_NAME = "Keepall";
const SITE_HOST = "www.keepall.app";
const BACKUP_FILE = ".keepall.zip";
const CLOSE_GLYPH = "×";

export function InstallVisual({ lang, platform = "computer", compact = false }: { lang: SiteLanguage; platform?: "computer" | "android" | "iphone"; compact?: boolean }) {
  const t = getTranslations(lang, "SiteHelpVisual");
  const desktop = platform === "computer";
  const iphone = platform === "iphone";
  return <div className={`kh-install-visual ${desktop ? "" : "kh-install-phone"} ${compact ? "kh-install-compact" : ""}`} aria-hidden="true">
    <div className="kh-browser">
      <div className="kh-browser-tab"><LogoIcon className="size-4" /><span>{PRODUCT_NAME}</span><span>{CLOSE_GLYPH}</span></div>
      <div className="kh-browser-address"><span>{SITE_HOST}</span><span className="kh-install-target"><HugeiconsIcon icon={desktop ? ComputerArrowDownIcon : iphone ? Share08Icon : MoreVerticalIcon} size={20} /></span></div>
      <div className="kh-browser-library"><Image src="/marketing/app-library.webp" alt="" width={1440} height={860} sizes="(max-width: 600px) 90vw, 700px" /></div>
      <div className="kh-install-popover">
        <LogoIcon className="size-9" />
        <strong>{t(`install.${platform}.prompt`)}</strong>
        <span>{SITE_HOST}</span>
        <span className="kh-illustrated-button">{t(`install.${platform}.button`)}</span>
      </div>
    </div>
    <div className="kh-install-label"><span>{"01"}</span>{t(`install.${platform}.firstStep`)}<ArrowRightIcon /><span>{"02"}</span>{t(`install.${platform}.secondStep`)}</div>
  </div>;
}

export function GuideFigure({ lang, visual }: { lang: SiteLanguage; visual: GuideVisual }) {
  const t = getTranslations(lang, "SiteHelpVisual");
  if (visual.kind === "install") return <figure className="kh-figure"><InstallVisual lang={lang} platform={visual.platform} /><figcaption>{t(`install.${visual.platform}.caption`)}</figcaption></figure>;
  if (visual.kind === "image") return <figure className={`kh-figure ${visual.portrait ? "kh-figure-portrait" : ""}`}><div className="kh-figure-image"><Image src={visual.src} alt={visual.alt} width={visual.width} height={visual.height} sizes="(max-width: 800px) 90vw, 740px" /></div><figcaption>{visual.caption}</figcaption></figure>;
  if (visual.kind === "video") return <figure className="kh-figure kh-video"><video controls playsInline preload="none" poster={visual.poster} aria-label={visual.caption}><source src={`${visual.src}.webm`} type="video/webm" /><source src={`${visual.src}.mp4`} type="video/mp4" /></video><figcaption>{visual.caption} <span>{t("recorded")}</span></figcaption></figure>;
  if (visual.kind === "transfer") return <figure className="kh-figure"><div className="kh-transfer"><div><HugeiconsIcon icon={ComputerIcon} size={30} /><strong>{t("transferFrom")}</strong><span>{t("transferExport")}</span></div><ArrowRightIcon /><div><BackupIcon className="size-8" /><strong>{BACKUP_FILE}</strong><span>{t("transferKeep")}</span></div><ArrowRightIcon /><div><HugeiconsIcon icon={SmartPhone01Icon} size={30} /><strong>{t("transferTo")}</strong><span>{t("transferImport")}</span></div></div><figcaption>{t("transferCaption")}</figcaption></figure>;
  return <figure className="kh-figure"><div className="kh-offline"><div><HugeiconsIcon icon={WifiOff01Icon} size={26} /><h3>{t("offlineTitle")}</h3><span><NoteIcon />{t("offlineNotes")}</span><span><LinkIcon />{t("offlineArticles")}</span><span><TextFileIcon />{t("offlineDocuments")}</span><span><ImageIcon />{t("offlineImages")}</span><span><VideoIcon />{t("offlineVideos")}</span></div><div><LinkIcon className="size-7" /><h3>{t("internetTitle")}</h3><span>{t("internetWebsites")}</span><span>{t("internetPreviews")}</span><span>{t("internetImages")}</span></div></div><figcaption>{t("offlineCaption")}</figcaption></figure>;
}
