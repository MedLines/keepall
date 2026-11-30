import { ItemOpenLink } from "./item-open-link";
import type { DocumentItem } from "@/domain/document";
import type { NoteItem } from "@/domain/note";

import { LibraryTextPreview } from "./library-text-preview";
import { ItemTypeBadge, ItemTypeIcon } from "./item-type-icon";
import { CardNote, CardPin } from "./library-card-details";
import { SearchHighlight } from "./search-highlight";
import { ItemViewTransition } from "./item-view-transition";
import { TextDocumentLoading } from "./document-loading-content";
import { useFormatLocale, useTranslations, type Translations } from "@/i18n/use-translations";
import { useItemTitles } from "./use-item-titles";

function previewStatus(t: Translations<"LibraryReadingCard">, text: string | null, type: "note" | "document") {
  if (text === null) return t("previewUnavailable");
  return type === "note" ? t("noTextPreview") : t("emptyFile");
}

export function LibraryReadingCard({ item, text, query, pinned, openHref, onOpen }: {
  item: NoteItem | DocumentItem; text: string | null | undefined; query: string; pinned: boolean; openHref?: string; onOpen: () => void;
}) {
  const titles = useItemTitles();
  const t = useTranslations("LibraryReadingCard");
  const title = titles.listTitle(item);
  const locale = useFormatLocale();
  // An untitled note reads as its content; a title derived from the first line would repeat it.
  const showTitle = item.type === "document" || Boolean(item.title.trim());
  const preview = <div className="library-reading-inset media-squircle-inset" data-document-preview={item.type === "document" ? text ?? undefined : undefined}>
    {text === undefined ? <TextDocumentLoading compact /> : text?.trim() ? <LibraryTextPreview text={text} markdown={item.format === "markdown"} query={query} /> : <div className="library-reading-empty">
      <ItemTypeIcon item={item} className="size-8" />
      <p>{previewStatus(t, text, item.type)}</p>
    </div>}
    <ItemTypeBadge item={item} />
  </div>;
  const body = <>
    <div className="library-reading-media">
      <div className="library-card-media">
        {item.type === "document" ? <ItemViewTransition itemId={item.id} assetId={item.assetId} kind="document" source>{preview}</ItemViewTransition> : preview}
      </div>
    </div>
    {showTitle ? <h2 className="library-card-title library-reading-title">{pinned ? <CardPin /> : null}<span className="truncate" dir="auto"><SearchHighlight text={title} query={query} /></span></h2> : null}
  </>;
  const className = "library-reading-open block min-w-0 w-full text-start";
  return <div className="min-w-0">
    {item.deletedAt !== undefined ? <div className={className}>{body}</div> : openHref ? <ItemOpenLink href={openHref} aria-label={t("open", { title })} className={className}>{body}</ItemOpenLink>
      // oxlint-disable-next-line design-system/no-rebuilt-primitives -- a whole-card hit area around the card's content, not a button control
      : <button type="button" aria-label={t("open", { title })} onClick={onOpen} className={className}>{body}</button>}
    <p className={`library-card-file${showTitle ? "" : " library-reading-file"}`} title={item.type === "document" ? item.sourceFileName : undefined}>
      {item.type === "document" ? <SearchHighlight text={item.sourceFileName} query={query} /> : <>
        {pinned && !showTitle ? <CardPin className="me-1 inline-flex size-4 align-text-bottom" /> : null}
        {t.rich(item.deletedAt !== undefined ? "movedToTrash" : "edited", {
          date: new Date(item.updatedAt).toLocaleDateString(locale, { month: "short", day: "numeric", year: "numeric" }),
          time: chunks => <time dateTime={new Date(item.updatedAt).toISOString()}>{chunks}</time>,
        })}</>}
    </p>
    {item.type === "document" && item.noteContent.trim() ? <div className="mt-2"><CardNote content={item.noteContent} format={item.noteFormat} title={title} query={query} openHref={openHref} onOpen={onOpen} readOnly={item.deletedAt !== undefined} /></div> : null}
  </div>;
}
