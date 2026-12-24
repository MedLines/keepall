import { ItemOpenLink } from "./item-open-link";
import { useState, type ReactElement } from "react";
import { Tooltip } from "@/components/ui/primitives/tooltip";
import { linkFaviconUrls, noteCardText } from "@/domain/card-display";
import { DocumentIcon } from "@/components/ui/primitives/document-icon";
import { SearchHighlight } from "./search-highlight";
import { ExternalLinkIcon, LinkIcon, NoteIcon, PinIcon } from "@/components/ui/primitives/icons";
import { useTranslations } from "@/i18n/use-translations";

/**
 * Pin glyph marking an item pinned in the current collection.
 *
 * @import import { CardPin } from "@/app/library-card-details";
 */
export function CardPin({ className = "flex size-4" }: { className?: string }) {
  const t = useTranslations("LibraryCardDetails");
  return <span role="img" aria-label={t("pinned")} className={`library-card-pin ${className} shrink-0 items-center justify-center text-text-secondary`}><PinIcon className="size-4" /><span className="sr-only">{t("pinned")}</span></span>;
}

function SourceFavicon({ url }: { url: string }) {
  const [index, setIndex] = useState(0);
  const src = linkFaviconUrls(url, { size: 32 })[index];
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element -- tiny remote favicons use the existing source fallback chain
    <img src={src} alt="" width={11} height={11} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="size-[1em] shrink-0 object-contain" onError={() => setIndex(previous => previous + 1)} />
  ) : <LinkIcon className="size-[1em] shrink-0" />;
}

/**
 * External source host for links and images, with favicon and external-arrow glyph; opens the website.
 *
 * @import import { CardSource } from "@/app/library-card-details";
 */
export function CardSource({ url, query = "", showFavicon = true }: { url: string; query?: string; showFavicon?: boolean }) {
  let host = url;
  try { host = new URL(url).hostname; } catch { /* Older imports can contain a raw source label. */ }
  return <a href={url} target="_blank" rel="noopener noreferrer" className="library-card-source library-card-hit-area">
    {showFavicon ? <span aria-hidden="true" className="library-card-icon-slot"><SourceFavicon key={url} url={url} /></span> : null}
    <span className="truncate"><SearchHighlight text={host} query={query} /></span><ExternalLinkIcon className="size-3 shrink-0" />
  </a>;
}

/**
 * One-line excerpt of an item's personal note or caption that opens the Keepall item; render only when there is content.
 *
 * @import import { CardNote } from "@/app/library-card-details";
 */
export function CardNote({ content, format, title, openHref, onOpen, readOnly = false, query = "", iconOnly = false }: {
  content: string; format?: "markdown"; title: string; openHref?: string; onOpen: () => void; readOnly?: boolean; query?: string; iconOnly?: boolean;
}) {
  const t = useTranslations("LibraryCardDetails");
  if (!content.trim()) return null;
  const text = noteCardText({ content: content.slice(0, 600), format });
  const body = <><span role="img" aria-label={format === "markdown" ? t("markdownNote") : t("note")} className="library-card-icon-slot">
    {format === "markdown" ? <DocumentIcon format="markdown" className="item-type-icon--markdown size-4" /> : <NoteIcon className="item-type-icon--note size-4" />}
  </span>{iconOnly ? null : <span className="truncate" dir="auto"><SearchHighlight text={text} query={query} /></span>}</>;
  const className = `${iconOnly ? "library-attached-note-icon" : "library-attached-note"} library-card-hit-area`;
  const trigger = readOnly ? <div className={className} tabIndex={iconOnly ? 0 : undefined} aria-label={t("notesFor", { title })}>{body}</div> : openHref ? <ItemOpenLink href={openHref} aria-label={t("openNotesFor", { title })} className={className}>{body}</ItemOpenLink>
    // oxlint-disable-next-line design-system/no-rebuilt-primitives -- the notes preview is the open target, not a button control
    : <button type="button" onClick={onOpen} aria-label={t("openNotesFor", { title })} className={className}>{body}</button>;
  return iconOnly ? <NoteExcerptTooltip trigger={trigger} text={text} format={format} /> : trigger;
}

function NoteExcerptTooltip({ trigger, text, format }: { trigger: ReactElement; text: string; format?: "markdown" }) {
  const t = useTranslations("LibraryCardDetails");
  const normalized = text.replace(/\s+/g, " ").trim();
  const cutoff = normalized.slice(0, 240).lastIndexOf(" ");
  const excerpt = normalized.length > 240 ? `${normalized.slice(0, cutoff > 180 ? cutoff : 240).trimEnd()}…` : normalized;
  return <Tooltip content={<>
    <p className="mb-2 text-xs font-medium text-text-secondary">{format === "markdown" ? t("markdownNote") : t("note")}</p>
    <p className="library-note-excerpt" data-truncated={normalized.length > 200 || undefined} dir="auto">{excerpt}</p>
  </>} delay={100} closeDelay={100} side="top" align="end" collisionPadding={12} layerClassName="z-[90]" unstyled className="library-note-tooltip ui-popover w-72 max-w-[calc(100vw-2rem)] p-3">{trigger}</Tooltip>;
}
