"use client";

import { ItemOpenLink } from "./item-open-link";
import { ItemViewTransition } from "./item-view-transition";
import { noteListSecondary, noteCardText } from "@/domain/card-display";
import type { Item } from "@/domain/item";
import type { SearchExcerpt } from "@/domain/search";
import { CardNote, CardPin, CardSource } from "./library-card-details";
import { ItemTypeBadge } from "./item-type-icon";
import { SearchHighlight, SearchResult } from "./search-highlight";
import { useTranslations } from "@/i18n/use-translations";
import { useItemTitles } from "./use-item-titles";

export function LibraryListContent({ item, pinned, onOpen, openHref, query = "", tagNames = [], searchExcerpt }: {
  item: Item;
  pinned: boolean;
  onOpen: () => void;
  openHref?: string;
  query?: string;
  tagNames?: readonly string[];
  searchExcerpt?: SearchExcerpt;
}) {
  const titles = useItemTitles();
  const t = useTranslations("LibraryListContent");
  const title = item.type === "image" ? item.title.trim() || t("image") : titles.listTitle(item);
  const sourceUrl = item.type === "link" ? item.url : item.type === "image" ? item.sourceUrl : "";
  const personalNote = item.type === "image" ? { content: item.caption, format: item.captionFormat }
    : item.type === "link" || item.type === "document" ? { content: item.noteContent ?? "", format: item.noteFormat } : null;
  const secondary = item.type === "note" ? noteListSecondary(item)
    : item.type === "document" && ![item.sourceFileName, item.sourceFileName.replace(/\.(pdf|md|txt)$/i, "")]
      .some(name => name.toLocaleLowerCase() === title.toLocaleLowerCase()) ? item.sourceFileName
    : item.type === "image" && item.caption.trim() ? noteCardText({ content: item.caption.slice(0, 600), format: item.captionFormat })
    : "";
  const titleText = <span className="library-list-title">
    <span className="truncate" dir="auto"><SearchHighlight text={title} query={query} /></span>
  </span>;
  const text = item.type === "document" && item.format !== "pdf"
    ? <ItemViewTransition itemId={item.id} assetId={item.assetId} kind="document" source>{titleText}</ItemViewTransition> : titleText;
  const openClass = "library-list-open min-w-0 flex-1 text-start";
  const hasNote = Boolean(personalNote?.content.trim());
  const galleryCount = item.type === "image" && item.assetIds.length > 1 ? item.assetIds.length : null;
  return <SearchResult item={item} query={query} tagNames={tagNames} excerpt={searchExcerpt}>
    <div className="library-list-title-row">
      {item.deletedAt !== undefined ? <div className={openClass}>{text}</div> : item.type === "link" ? (
        <a href={item.url} target="_blank" rel="noopener noreferrer" aria-label={t("open", { title: titles.listTitle(item) })} className={openClass}>{text}</a>
      ) : openHref ? (
        <ItemOpenLink href={openHref} aria-label={t("open", { title: titles.listTitle(item) })} className={openClass}>{text}</ItemOpenLink>
      // oxlint-disable-next-line design-system/no-rebuilt-primitives -- the list row's text is the open target, not a button control
      ) : <button type="button" onClick={onOpen} aria-label={t("open", { title: titles.listTitle(item) })} className={openClass}>{text}</button>}
    </div>
    <div className="library-list-secondary">
      <div className="library-list-icons">
        <ItemTypeBadge item={item} variant="list" />
        {personalNote && hasNote ? <CardNote {...personalNote} title={titles.listTitle(item)} openHref={openHref} onOpen={onOpen} readOnly={item.deletedAt !== undefined} query={query} iconOnly /> : null}
        {pinned ? <CardPin /> : null}
      </div>
      {galleryCount ? <span className="library-list-image-count">{t("imageCount", { count: galleryCount })}</span> : null}
      {sourceUrl ? <CardSource url={sourceUrl} query={query} showFavicon={false} />
        : secondary ? <span className="library-list-summary" dir="auto"><SearchHighlight text={secondary} query={query} /></span> : null}
    </div>
  </SearchResult>;
}
