"use client";

import Link from "next/link";
import { Tooltip, TooltipProvider } from "@/components/ui/primitives/tooltip";
import { ContextMenu } from "@/components/ui/primitives/context-menu";
import { motion, useReducedMotion } from "motion/react";
import { useId, useState, type ReactNode } from "react";
import { ScrollPanel } from "@/components/ui/primitives/scroll-panel";
import type { ImageAnalysis } from "@/domain/image-analysis";
import { CheckIcon, ChevronDownIcon, CopyIcon, OcrIcon, PaletteIcon, SearchIcon } from "@/components/ui/primitives/icons";
import styles from "./image-tools-panel.module.css";
import { IconButton } from "@/components/ui/primitives/button";
import { menuItemClassName } from "@/components/ui/primitives/menu-item";
import { useTranslations } from "@/i18n/use-translations";

function swatchTextColor(hex: string) {
  const rgb = [1, 3, 5].map(offset => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255)
    .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  const luminance = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  const blackContrast = (luminance + 0.05) / 0.05;
  const whiteContrast = 1.05 / (luminance + 0.05);
  return blackContrast >= whiteContrast ? "#000000" : "#FFFFFF";
}

function ResultSection({ title, icon, action, children }: {
  title: string; icon: ReactNode; action?: ReactNode; children: ReactNode;
}) {
  const t = useTranslations("ImageToolResults");
  const [expanded, setExpanded] = useState(true);
  const contentId = useId();
  return <div className="library-panel min-w-0 border border-border-control bg-bg-image-viewer p-4 sm:p-5">
    <div className="flex items-center gap-2">
      <h2 className="flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold text-text-primary">{icon}<span>{title}</span></h2>
      {action}
      {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- a section's disclosure row, not a button control */}
      <Tooltip content={expanded ? t("collapseSection", { title }) : t("expandSection", { title })} describe={false}><button type="button" aria-label={title} aria-expanded={expanded} aria-controls={contentId} onClick={() => setExpanded(value => !value)} className={styles.sectionToggle}>
        <ChevronDownIcon className={`size-4 ${expanded ? "" : "-rotate-90"}`} />
      </button></Tooltip>
    </div>
    <div id={contentId} hidden={!expanded} className="space-y-3 pt-2">{children}</div>
  </div>;
}

function CopyFeedback({ copied }: { copied: boolean }) {
  const reduceMotion = useReducedMotion();
  const transition = reduceMotion ? { duration: 0 } : { type: "spring" as const, duration: 0.3, bounce: 0 };
  const visible = { opacity: 1, scale: 1, filter: "blur(0px)" };
  const hidden = { opacity: 0, scale: 1, filter: "blur(0px)" };
  const exiting = { opacity: 0, scale: reduceMotion ? 1 : 0.25, filter: reduceMotion ? "blur(0px)" : "blur(4px)" };
  return <span aria-hidden="true" data-copy-feedback data-copied={copied} className="relative block size-4">
    <motion.span data-copy-icon="copy" initial={false} animate={copied ? exiting : visible} transition={transition} className="absolute inset-0"><CopyIcon className="size-4" /></motion.span>
    <motion.span data-copy-icon="check" initial={false} animate={copied ? visible : hidden} transition={transition} className="absolute inset-0"><CheckIcon className="size-4" /></motion.span>
  </span>;
}

export function PaletteSection({ palette, copied, onCopy, allowLibrarySearch = true, portalContainer }: {
  palette: string[];
  allowLibrarySearch?: boolean;
  portalContainer?: HTMLElement | null;
  copied: string | null;
  onCopy: (value: string, key: string) => void;
}) {
  const t = useTranslations("ImageToolResults");
  return <ResultSection title={t("palette")} icon={<PaletteIcon className="size-4" />}>
    {palette.length ? <TooltipProvider delay={250}>
        <ul className={styles.palette} aria-label={t("imageColors")}>
          {palette.map(hex => <li key={hex}><PaletteSwatch portalContainer={portalContainer} allowLibrarySearch={allowLibrarySearch} hex={hex} copied={copied === hex} onCopy={() => onCopy(hex, hex)} /></li>)}
        </ul>
      </TooltipProvider> : <p className="text-sm text-text-secondary">{t("noColors")}</p>}
  </ResultSection>;
}

export function PaletteSwatch({ hex, copied, onCopy, allowLibrarySearch, portalContainer }: { hex: string; copied: boolean; onCopy: () => void; allowLibrarySearch: boolean; portalContainer?: HTMLElement | null }) {
  const t = useTranslations("ImageToolResults");
  const menuItem = menuItemClassName();
  return <ContextMenu.Root>
    <Tooltip content={hex} side="top" container={portalContainer} delay={600} describe={false}>
      {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- Base UI renders the swatch trigger on this element */}
      <ContextMenu.Trigger render={<button type="button" />} onKeyDown={event => {
        if (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10")) return;
        event.preventDefault();
        const bounds = event.currentTarget.getBoundingClientRect();
        event.currentTarget.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: bounds.left + bounds.width / 2, clientY: bounds.bottom }));
      // eslint-disable-next-line shadcn/no-inline-styles -- The swatch shows a colour extracted from the user's image.
      }} className={`ui-control ${styles.swatch}`} style={{ backgroundColor: hex, color: swatchTextColor(hex) }} aria-label={t("copyColorLabel", { hex })} onClick={onCopy}>
        <span className="font-mono text-xs tabular-nums">{hex}</span>
        <span className={styles.swatchFeedback} data-copied={copied}><CopyFeedback copied={copied} /></span>
      </ContextMenu.Trigger>
    </Tooltip>
    <ContextMenu.Portal container={portalContainer}>
      <ContextMenu.Positioner sideOffset={4} collisionPadding={8} positionMethod="fixed" className="z-[60]">
        <ContextMenu.Popup aria-label={t("colorMenu", { hex })} className="w-72 max-w-[calc(100vw-1rem)]">
          <ContextMenu.Group>
            <ContextMenu.GroupLabel className="px-3 py-2 text-xs text-text-secondary">{hex}</ContextMenu.GroupLabel>
            <ContextMenu.Item className={menuItem} onClick={onCopy}><CopyIcon className="size-4" />{t("copyColor")}</ContextMenu.Item>
            {allowLibrarySearch ? <ContextMenu.LinkItem closeOnClick render={<Link href={`/?q=${encodeURIComponent(`color:${hex}`)}`} />} className={menuItem}><SearchIcon className="size-4" />{t("searchNearbyColors")}</ContextMenu.LinkItem> : null}
          </ContextMenu.Group>
        </ContextMenu.Popup>
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  </ContextMenu.Root>;
}

export function ScreenshotTextSection({ ocr, slide, copied, onCopy }: {
  ocr: NonNullable<ImageAnalysis["ocr"]>;
  slide: number;
  copied: boolean;
  onCopy: (value: string, key: string) => void;
}) {
  const t = useTranslations("ImageToolResults");
  return <ResultSection title={t("screenshotText")} icon={<OcrIcon className="size-4" />} action={ocr.text ? <Tooltip content={t("copyText")} describe={false}><IconButton size="lg" aria-label={t("copyText")} onClick={() => onCopy(ocr.text, "ocr")}><CopyFeedback copied={copied} /></IconButton></Tooltip> : null}>
    <p className="text-xs text-text-secondary" title={t("mayContainMistakes")}>{t("confidence", { confidence: Math.round(ocr.confidence) / 100 })}</p>
    {ocr.text ? <ScrollPanel role="region" aria-label={t("extractedText", { index: slide + 1 })} className={styles.text} viewportClassName="max-h-64 px-4 py-3" viewportProps={{ tabIndex: 0 }}>
      <p className="select-text whitespace-pre-wrap break-words text-sm leading-6 text-text-primary wrap-anywhere">{ocr.text}</p>
    </ScrollPanel> : <p className="text-sm text-text-secondary">{t("noText")}</p>}
  </ResultSection>;
}
