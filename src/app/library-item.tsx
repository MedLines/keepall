"use client";

import { useTranslations } from "@/i18n/use-translations";
import {
  type DragEvent,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Item } from "@/domain/item";
import type { NoteItem } from "@/domain/note";
import type { LibraryLayout } from "@/domain/library-view";
import type { SearchExcerpt } from "@/domain/search";
import {
  BROWSE_CHROME_FADE_S,
  useBrowseChromeVisible,
} from "./item-media-layout";
import { LibraryItemMedia } from "./library-item-media";
import { LibraryVideoPreview } from "./library-video-preview";
import { prepareDocumentNavigationPreview } from "./item-navigation-snapshot";
import { usePreviewEnrichViewport } from "./use-preview-enrich-viewport";
import { LibrarySelectionControl } from "./library-selection-control";
import { LibraryCardContent, LibraryCardMetadata } from "./library-card-content";
import { DeleteIcon, MoreIcon, PlayIcon } from "@/components/ui/primitives/icons";
import { ItemTypeBadge } from "./item-type-icon";
import type { OrgNameSuggestion } from "@/domain/capture-org";
import type { MasonryPlacement } from "./library-masonry";
import { LibraryListContent } from "./library-list-content";
import { ItemOrganizerDrawer } from "./item-organizer-drawer";
import { ItemContextMenu } from "./item-context-menu";
import { useArticleCapture } from "./use-article-capture";
import { ITEMS_CHANGED_EVENT } from "./items-events";
import { requestManualPreviewEnrich } from "./preview-enrich-coordinator";
import {
  ImageItemEditDialog,
  LinkItemEditDialog,
  NoteItemEditDialog,
  VideoItemEditDialog,
  DocumentItemEditDialog,
  type ImageDetailsDraft,
  type LinkDetailsDraft,
  type NoteDetailsDraft,
  type VideoDetailsDraft,
  type DocumentDetailsDraft,
} from "./item-edit-dialog";
import { Button } from "@/components/ui/primitives/button";
import { useItemTitles } from "./use-item-titles";

export type PendingMutation =
  | { op: "save-note"; id: string }
  | { op: "save-link"; id: string }
  | { op: "save-image"; id: string }
  | { op: "save-video"; id: string }
  | { op: "save-document"; id: string }
  | { op: "delete"; id: string }
  | { op: "assign-tag"; id: string }
  | { op: "unassign-tag"; id: string }
  | { op: "assign-collection"; id: string }
  | { op: "create-collection" }
  | { op: "rename-collection"; id: string }
  | { op: "delete-collection"; id: string }
  | { op: "delete-tag"; id: string }
  | { op: "bulk-delete" }
  | { op: "bulk-assign-tag" }
  | { op: "bulk-unassign-tag" }
  | { op: "bulk-assign-collection" }
  | { op: "bulk-clear-collection" }
  | { op: "pin-item"; collectionId: string; itemId: string }
  | { op: "unpin-item"; collectionId: string; itemId: string };

export type LibraryItemProps = {
  placement?: MasonryPlacement;
  item: Item;
  searchQuery?: string;
  searchExcerpt?: SearchExcerpt;
  trashActions?: { onRestore: () => void; onDelete: () => void };
  inspected: boolean;
  openHref?: string;
  onOpenInspect: () => void;
  onPrepareOpen?: (animate: boolean) => void;
  onPreview?: (animate?: boolean) => void;
  tagNames: { id: string; name: string }[];
  tagError: string | null;
  collections: { id: string; name: string }[];
  collectionError: string | null;
  editing: boolean;
  pendingDelete: boolean;
  mutationBusy: boolean;
  pendingMutation: PendingMutation | null;
  editError: string | null;
  /** The stored note, when the last save found text newer than the draft started from. */
  editConflict?: NoteItem | null;
  /** The note's image the last save couldn't find in the library. */
  editMissingImageId?: string | null;
  onSaveNote: (draft: NoteDetailsDraft) => void;
  onSaveLink: (draft: LinkDetailsDraft) => void;
  onSaveImage: (draft: ImageDetailsDraft) => void;
  onSaveVideo: (draft: VideoDetailsDraft) => void;
  onSaveDocument: (draft: DocumentDetailsDraft) => void;
  onCancelEdit: () => void;
  /** Told while this card's editor is mounted. */
  trackEditor?: (itemId: string) => () => void;
  onAddTag: (name: string) => void;
  onAddCollection: (name: string) => void;
  onClearCollection: () => void;
  onBrowseCollection: (collectionId: string) => void;
  onBrowseTag: (tagId: string) => void;
  onRemoveTag: (tagId: string) => void;
  onStartEdit: () => void;
  onStartDelete: () => void;
  selected: boolean;
  selectionActive: boolean;
  onToggleSelect: () => void;
  tagSuggestions: OrgNameSuggestion[];
  collectionSuggestions: OrgNameSuggestion[];
  dragEnabled: boolean;
  isDragging: boolean;
  onItemDragStart: (event: DragEvent<HTMLElement>) => void;
  onItemDragEnd: () => void;
  pinVisible: boolean;
  pinned: boolean;
  onTogglePin: () => void;
  layoutMode: LibraryLayout;
};

export function LibraryItem({
  placement,
  item,
  searchQuery = "",
  searchExcerpt,
  trashActions,
  inspected,
  openHref,
  onOpenInspect,
  onPrepareOpen,
  onPreview,
  tagNames,
  tagError,
  collections,
  collectionError,
  editing,
  pendingDelete,
  mutationBusy,
  pendingMutation,
  editError,
  editConflict = null,
  editMissingImageId = null,
  onSaveNote,
  onSaveLink,
  onSaveImage,
  onSaveVideo,
  onSaveDocument,
  onCancelEdit,
  trackEditor,
  onAddTag,
  onAddCollection,
  onClearCollection,
  onBrowseCollection,
  onBrowseTag,
  onRemoveTag,
  onStartEdit,
  onStartDelete,
  selected,
  selectionActive,
  onToggleSelect,
  tagSuggestions,
  collectionSuggestions,
  dragEnabled,
  isDragging,
  onItemDragStart,
  onItemDragEnd,
  pinVisible,
  pinned,
  onTogglePin,
  layoutMode,
}: LibraryItemProps) {
  const titles = useItemTitles();
  const t = useTranslations("LibraryItem");
  const [organizerOpen, setOrganizerOpen] = useState(false);
  const [organizerSide, setOrganizerSide] = useState<"left" | "right">("right");
  const [imageRatio, setImageRatio] = useState(1.6);
  const [fetchingPreview, setFetchingPreview] = useState(false);
  const articleCapture = useArticleCapture(item.type === "link" && !trashActions ? item : null,
    () => window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT)), mutationBusy);
  const [videoHovered, setVideoHovered] = useState(false);
  const stopVideoPreview = useCallback(() => setVideoHovered(false), []);
  const actionsRef = useRef<HTMLButtonElement>(null);
  const reduceMotion = useReducedMotion();
  const router = useRouter();
  const [prefetchOnIntent, setPrefetchOnIntent] = useState(false);
  const prepareRoute = () => {
    if (!selectionActive && !trashActions && openHref?.startsWith("/items/")) {
      setPrefetchOnIntent(true);
      if (item.type === "document") prepareDocumentNavigationPreview(item);
      if (item.type === "note") router.prefetch(openHref);
    }
  };

  const checkboxVisible = selected || selectionActive;
  const availableTagSuggestions = tagSuggestions.filter(
    (entry) => !item.tagIds.includes(entry.id),
  );
  const availableCollectionSuggestions = collectionSuggestions.filter(
    (entry) => !item.collectionIds.includes(entry.id),
  );

  const title = titles.listTitle(item);
  const actionLabel = titles.actionLabel(item);
  const isList = layoutMode === "list";
  const videoPreviewEnabled = item.type === "video" && !reduceMotion && !selectionActive && !trashActions && !inspected && !editing && !pendingDelete && !isDragging && !organizerOpen;
  const hasGridFooter = item.type !== "image" || Boolean(
    trashActions || searchQuery.trim() || item.title.trim() || item.caption.trim() || item.sourceUrl ||
    (pinVisible && pinned) || collections.length || tagNames.length || pendingDelete
  );
  const isPdf = item.type === "document" && item.format === "pdf";
  const hasMedia = item.type === "image" || item.type === "link" || item.type === "video" || isPdf;
  const rowRef = useRef<HTMLLIElement>(null);
  const measureElement = placement?.measureElement;
  const setRowRef = useCallback((node: HTMLLIElement | null) => {
    rowRef.current = node;
    measureElement?.(node);
  }, [measureElement]);
  const measureOnly = placement?.measureOnly === true;
  useLayoutEffect(() => editing ? trackEditor?.(item.id) : undefined, [editing, item.id, trackEditor]);
  usePreviewEnrichViewport(
    rowRef,
    !measureOnly && !trashActions && item.type === "link" ? item : null,
  );

  const chromeVisible = useBrowseChromeVisible(layoutMode, reduceMotion);
  const chromeMotion = {
    initial: false as const,
    animate: { opacity: chromeVisible ? 1 : 0 },
    transition: {
      duration: chromeVisible ? BROWSE_CHROME_FADE_S.in : BROWSE_CHROME_FADE_S.out,
      ease: "easeOut" as const,
    },
  };

  /* Cover morphs; sizing on the motion node only (avoids double-box stretch). */
  const mediaSlot = (
    <div
      data-kind={isList ? item.type : undefined}
      className={
        isList
          ? "library-list-thumbnail relative shrink-0 overflow-hidden bg-bg-reading"
          : "library-card-media relative"
      }
    >
      {inspected ? (
        <div
          className={isList ? "size-full" : "w-full"}
          style={isList ? undefined : { aspectRatio: imageRatio }}
          aria-hidden
        />
      ) : (
        <div
          className={
            isList
              ? "size-full"
              : item.type === "link"
                ? "w-full"
                : trashActions ? "w-full" : "library-card-open w-full cursor-pointer"
          }
          onClick={
            trashActions || isList || item.type === "link" || openHref
              ? undefined
              : onOpenInspect
          }
          onKeyDown={
            trashActions || isList || item.type === "link" || openHref
              ? undefined
              : (e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onOpenInspect();
                  }
                }
          }
          role={trashActions || isList || item.type === "link" || openHref ? undefined : "button"}
          tabIndex={trashActions || isList || item.type === "link" || openHref ? undefined : 0}
          aria-label={
            trashActions || isList || item.type === "link" || openHref ? undefined : t("open", { title })
          }
        >
          <LibraryItemMedia
            item={item}
            variant={isList ? "card" : "grid"}
            compact={isList}
            faviconOnly={isList && item.type === "link"}
            deferLoading={measureOnly}
            onImageLoad={setImageRatio}
            className={isList ? "library-list-media size-full object-cover" : ""}
          />
        </div>
      )}
      {!isList && item.type === "link" && !inspected ? (
        <a
          aria-label={title}
          className="library-card-open absolute inset-0 z-[1]"
          draggable={false}
          href={item.url}
          rel="noreferrer"
          target="_blank"
        />
      ) : null}
      {item.type === "video" ? <LibraryVideoPreview assetId={item.assetId} active={videoPreviewEnabled && videoHovered} onStop={stopVideoPreview} /> : null}
      {item.type === "video" && isList && !inspected ? (
        <span data-testid="video-play-overlay" aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
          <span className="grid size-8 place-items-center rounded-full border border-border-media bg-bg-media/70 text-text-on-media backdrop-blur-sm">
            <PlayIcon className="size-4" />
          </span>
        </span>
      ) : null}
      {!isList && hasMedia && !inspected ? <ItemTypeBadge item={item} /> : null}
    </div>
  );

  const cardActions = !inspected && !editing && !pendingDelete ? (
    // oxlint-disable-next-line design-system/no-rebuilt-primitives -- the card's actions chrome over the media, not a button control
    <button type="button"
      ref={actionsRef}
      aria-label={t("actionsFor", { title: actionLabel })}
      data-item-actions={item.id}
      disabled={mutationBusy}
      className={`library-card-actions absolute z-30 flex cursor-pointer items-center justify-center text-text-secondary hover:text-text-primary disabled:cursor-default ${isList ? "library-list-actions library-card-media-chrome" : "library-card-media-chrome library-card-corner-control library-card-corner-end"}`}
    >
      <MoreIcon className="size-4" />
    </button>
  ) : null;

  const assignedCollections = item.collectionIds
    .map((id) => collectionSuggestions.find((entry) => entry.id === id))
    .filter((entry): entry is OrgNameSuggestion => Boolean(entry));

  return (
    <ItemContextMenu
      trashActions={trashActions}
      title={actionLabel}
      trigger={cardActions}
      openHref={item.type === "link" ? item.url : openHref}
      tags={tagSuggestions}
      assignedTagIds={item.tagIds}
      collections={collectionSuggestions}
      assignedCollectionIds={item.collectionIds}
      collectionError={collectionError}
      onMoveToCollection={onAddCollection}
      onClearCollection={onClearCollection}
      triggerRef={actionsRef}
      busy={mutationBusy}
      disabled={inspected || editing || pendingDelete}
      tagError={tagError}
      onAddTag={onAddTag}
      onRemoveTag={onRemoveTag}
      onPreview={onPreview}
      onOpenFullItem={item.type === "link" && !trashActions ? onOpenInspect : undefined}
      onFetchPreview={item.type === "link" && !trashActions ? () => {
        if (fetchingPreview || item.previewStatus === "pending") return;
        setFetchingPreview(true);
        void requestManualPreviewEnrich(item.id, item.url).finally(() => setFetchingPreview(false));
      } : undefined}
      fetchingPreview={fetchingPreview || (item.type === "link" && item.previewStatus === "pending")}
      hasPreview={item.type === "link" && (item.previewStatus === "ready" || Boolean(item.previewTitle || item.previewDescription || item.previewAssetId))}
      onSaveArticle={item.type === "link" && !trashActions ? () => void articleCapture.capture() : undefined}
      savingArticle={articleCapture.saving}
      hasArticle={item.type === "link" && Boolean(item.article)}
      onEdit={onStartEdit}
      onDelete={onStartDelete}
      onTogglePin={pinVisible ? onTogglePin : undefined}
      pinned={pinned}
      onOrganize={() => {
        setOrganizerSide(document.documentElement.dir === "rtl" ? "left" : "right");
        setOrganizerOpen(true);
      }}
    >
    {(trigger) => <li
      ref={setRowRef}
      // eslint-disable-next-line shadcn/no-inline-styles -- Virtualizer placement.
      style={placement?.style}
      data-index={placement?.index}
      data-item-id={item.id}
      data-selection-active={selectionActive || undefined}
      tabIndex={0}
      aria-label={title}
      aria-description={t("keyboardHint")}
      aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Space Enter Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown"
      draggable={dragEnabled}
      className={`library-item-root min-w-0 focus-within:z-10 ${isList ? "@container library-list-item" : ""} ${isDragging ? "opacity-50" : ""}`}
      onDragStart={onItemDragStart}
      onDragEnd={onItemDragEnd}
      onPointerEnter={event => { prepareRoute(); if (videoPreviewEnabled && event.pointerType === "mouse") setVideoHovered(true); }}
      onPointerMove={event => { if (videoPreviewEnabled && event.pointerType === "mouse") setVideoHovered(true); }}
      onPointerLeave={stopVideoPreview}
      onFocus={prepareRoute}
      onTouchStart={prepareRoute}
      onClickCapture={event => {
        const link = (event.target as HTMLElement).closest("a");
        if (!selectionActive && link?.getAttribute("href")?.startsWith("/items/")) onPrepareOpen?.(event.detail > 0);
        if (!selectionActive || (event.target as HTMLElement).closest("label[data-visible], [data-item-actions]")) return;
        if (!event.currentTarget.contains(event.target as Node)) return;
        event.preventDefault();
        event.stopPropagation();
        if (!mutationBusy) onToggleSelect();
      }}
    >
      <ItemOrganizerDrawer
        open={organizerOpen}
        onOpenChange={(open) => {
          setOrganizerOpen(open);
          if (!open) {
            window.requestAnimationFrame(() => {
              actionsRef.current?.focus();
            });
          }
        }}
        side={organizerSide}
        itemTitle={actionLabel}
        tags={tagNames}
        collections={assignedCollections}
        tagSuggestions={availableTagSuggestions}
        collectionSuggestions={availableCollectionSuggestions}
        disabled={mutationBusy}
        pendingTag={
          pendingMutation?.op === "assign-tag" &&
          pendingMutation.id === item.id
        }
        pendingCollection={
          pendingMutation?.op === "assign-collection" &&
          pendingMutation.id === item.id
        }
        tagError={tagError}
        collectionError={collectionError}
        onAddTag={onAddTag}
        onRemoveTag={onRemoveTag}
        onMoveToCollection={onAddCollection}
        onMoveToUnsorted={onClearCollection}
      />
      {item.type === "image" && editing ? (
        <ImageItemEditDialog
          item={item}
          open
          busy={
            pendingMutation?.op === "save-image" &&
            pendingMutation.id === item.id
          }
          error={editError}
          onSave={onSaveImage}
          onOpenChange={(open) => {
            if (!open) onCancelEdit();
          }}
        />
      ) : null}
      {item.type === "video" && editing ? (
        <VideoItemEditDialog
          item={item}
          open
          busy={pendingMutation?.op === "save-video" && pendingMutation.id === item.id}
          error={editError}
          onSave={onSaveVideo}
          onOpenChange={(open) => { if (!open) onCancelEdit(); }}
        />
      ) : null}
      {item.type === "document" && editing ? (
        <DocumentItemEditDialog item={item} open error={editError}
          busy={pendingMutation?.op === "save-document" && pendingMutation.id === item.id}
          onSave={onSaveDocument} onOpenChange={(open) => { if (!open) onCancelEdit(); }}
        />
      ) : null}
      {item.type === "link" && editing ? (
        <LinkItemEditDialog
          item={item}
          open
          busy={pendingMutation?.op === "save-link" && pendingMutation.id === item.id}
          error={editError}
          onSave={onSaveLink}
          onOpenChange={(open) => { if (!open) onCancelEdit(); }}
        />
      ) : null}
      {item.type === "note" && editing ? (
        <NoteItemEditDialog
          item={item}
          open
          busy={pendingMutation?.op === "save-note" && pendingMutation.id === item.id}
          error={editError}
          conflict={editConflict}
          missingImageId={editMissingImageId}
          onSave={onSaveNote}
          onOpenChange={(open) => { if (!open) onCancelEdit(); }}
        />
      ) : null}
      <div
        data-selected={selected || undefined}
        className={
          isList
            ? "library-list-row group relative flex items-start gap-3"
            : `library-card group relative flex flex-col rounded-card pt-2 pe-2 ps-2 ${hasGridFooter ? "pb-0.5" : "pb-2"}`
        }
      >
      {trigger}
      <LibrarySelectionControl
        label={t("select", { title })}
        visible={checkboxVisible}
        selected={selected}
        disabled={mutationBusy}
        onToggle={onToggleSelect}
        className={
          isList
            ? `library-list-select library-card-media-chrome absolute z-20 flex items-center justify-center ${editing || pendingDelete ? "hidden" : ""}`
            : `library-card-media-chrome library-card-corner-control library-card-corner-start absolute z-20 flex items-center justify-center ${
                !chromeVisible
                  ? "pointer-events-none opacity-0"
                  : checkboxVisible
                    ? "pointer-events-auto opacity-100"
                    : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100"
              }`
        }
      />
      {isList ? trashActions ? <div className="library-list-media-open shrink-0">{mediaSlot}</div> : !pendingDelete ? (
        item.type === "link" ? (
          <a
            href={item.url}
            target="_blank"
            rel="noreferrer"
            aria-label={t("open", { title })}
            className="library-list-media-open shrink-0"
          >
            {mediaSlot}
          </a>
        ) : openHref ? (
          <Link
            href={openHref}
            prefetch={prefetchOnIntent}
            aria-label={t("open", { title })}
            className="library-list-media-open shrink-0"
          >
            {mediaSlot}
          </Link>
        ) : (
          // oxlint-disable-next-line design-system/no-rebuilt-primitives -- the list row's media is the preview hit area
          <button type="button" onClick={onOpenInspect} aria-label={t("preview", { title })} className="library-list-media-open shrink-0">{mediaSlot}</button>
        )
      ) : null : hasMedia ? (
        !trashActions && openHref && item.type !== "link" ? (
          <Link
            href={openHref}
            prefetch={prefetchOnIntent}
            aria-label={t("open", { title })}
            className="library-card-open block"
          >
            {mediaSlot}
          </Link>
        ) : mediaSlot
      ) : null}
      <motion.div
        {...chromeMotion}
        inert={selectionActive}
        hidden={!isList && !hasGridFooter}
        className={
          isList
            ? `min-w-0 flex-1 ${pendingDelete ? "" : "library-list-body"}`
            : `library-card-footer ${hasMedia ? "library-card-footer-with-media" : ""}`
        }
        // eslint-disable-next-line shadcn/no-inline-styles -- Pointer events follow the card chrome visibility state.
        style={{ pointerEvents: chromeVisible ? "auto" : "none" }}
      >
        {!isList ? (
          <LibraryCardContent
            item={item}
            query={searchQuery}
            searchExcerpt={searchExcerpt}
            tagNames={tagNames.map(tag => tag.name)}
            onOpen={onOpenInspect}
            openHref={trashActions ? undefined : openHref}
            pinned={pinVisible && pinned}
          />
        ) : (
          <div className={isList ? "min-w-0 flex-1 text-start" : undefined}>
            {isList && !pendingDelete ? (
              <LibraryListContent query={searchQuery} searchExcerpt={searchExcerpt} tagNames={tagNames.map(tag => tag.name)} item={item} pinned={pinVisible && pinned} onOpen={onOpenInspect} openHref={trashActions ? undefined : openHref} />
            ) : <p className="text-sm font-medium">{title}</p>}
          </div>
        )}
        {isList && !pendingDelete && !trashActions ? <LibraryCardMetadata className="library-list-metadata" collections={collections} tags={tagNames} onBrowseCollection={onBrowseCollection} onBrowseTag={onBrowseTag} onRemoveTag={onRemoveTag} /> : null}

        {!isList && !pendingDelete && !trashActions ? (
          <LibraryCardMetadata
            collections={collections}
            tags={tagNames}
            onBrowseCollection={onBrowseCollection}
            onBrowseTag={onBrowseTag}
            onRemoveTag={onRemoveTag}
          />
        ) : null}
        {trashActions ? <>
          {(collections.length > 0 || tagNames.length > 0) ? <p className="mt-2 truncate text-xs text-text-secondary">{[...collections, ...tagNames].map((entry) => entry.name).join(" · ")}</p> : null}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button size="sm" disabled={mutationBusy} onClick={trashActions.onRestore}>{t("restore")}</Button>
            <Button variant="danger-ghost" size="sm" disabled={mutationBusy} onClick={trashActions.onDelete}><DeleteIcon />{t("deletePermanently")}</Button>
          </div>
        </> : null}
      </motion.div>
      </div>
      {articleCapture.saving || articleCapture.saved ? <p role="status" className="mt-2 text-xs text-text-secondary">
        {articleCapture.saving ? t("savingArticle") : t("articleSaved")}
      </p> : null}
      {articleCapture.error ? <p role="alert" className="mt-2 text-xs text-text-danger">{articleCapture.error}</p> : null}
    </li>}
    </ItemContextMenu>
  );
}
