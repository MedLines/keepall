"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { ScrollPanel } from "@/components/ui/primitives/scroll-panel";
import type { Collection } from "@/domain/collection";
import type { DocumentItem } from "@/domain/document";
import type { ImageItem } from "@/domain/image";
import type { Item } from "@/domain/item";
import type { LinkItem } from "@/domain/link";
import type { NoteItem } from "@/domain/note";
import type { Tag } from "@/domain/tag";
import type { VideoItem } from "@/domain/video";
import { isolate } from "@/i18n/bidi";
import { useTranslations } from "@/i18n/use-translations";
import { LibraryFixtureContext, type LibraryFixture } from "@/app/library-fixture";
import { LibraryItem } from "@/app/library-item";
import { LibraryStartupContent } from "@/app/library-loading-content";
import { LibraryMainGrid } from "@/app/library-main-grid";
import type { MasonryPlacement } from "@/app/library-masonry";
import { LibraryShell } from "@/app/library-shell";
import { countSidebarItems } from "@/app/library-sidebar-counts";
import { LibraryTopBar } from "@/app/library-top-bar";
import { UndoNotice } from "@/app/undo-notice";
import { useShellMobile } from "@/app/use-shell-mobile";
import { useDesignTranslations } from "@/i18n/design";

const noop = () => {};
const NO_SELECTION: ReadonlySet<string> = new Set();
// Fixed dates keep the server and the browser rendering the same "Edited …" lines.
const day = (date: number) => Date.UTC(2026, 9, date, 12);
const COVER_ASSET = "design-cover";
const MARKDOWN_ASSET = "design-markdown-file";
/** The sample library's pictures, all served by this site, so the scene asks no outside service for one. */
const ASSET_URLS = {
  [COVER_ASSET]: "/blog/design-reference-library.webp",
  "design-cover-reading": "/marketing/reading-corner.webp",
  "design-cover-bookmarks": "/blog/browser-bookmarks.webp",
  "design-image-coast": "/marketing/keepall-coast.webp",
  "design-image-landscape": "/marketing/keepall-landscape.webp",
  "design-video-silk": "/marketing/demos/abstract-silk-poster.webp",
};
// The link card's source line loads the site's favicon, except for a URL with user info (linkFaviconUrls),
// which draws the link glyph instead, so the page asks no outside service for one.
const SAMPLE_LINK = "https://reader@studio-notes.example/design-references";
/**
 * The window the scene is laid out in, scaled to the frame: the app in a 1440 × 900 desktop window, the narrowest
 * where the library grid has three columns (gridColumnCount: 320px columns), or in a 390 × 900 phone window where
 * the app's shell is in its phone layout (useShellMobile).
 */
const DESKTOP_STAGE = { width: 1440, height: 900 };
const PHONE_STAGE = { width: 390, height: 900 };

/**
 * The introduction's sample screen: Keepall's library, drawn by the app's own shell, top bar, undo notice
 * and cards on invented items. LibraryFixtureContext feeds the cards their image and Markdown preview and
 * keeps the parts off IndexedDB, the keyboard and route prefetching. The whole screen is inert: a picture
 * of the app, out of the focus order and the accessibility tree, named once by its role="img" label.
 * It is laid out in a 1440 × 900 window and scaled down to the frame, so the top bar's container queries
 * and the three-column grid resolve as in the app at 1440; where the app takes its phone layout (below 768px) it is a 390px phone window.
 */
export function IntroScene() {
  const t = useDesignTranslations();
  const library = useTranslations("Library");
  const frameRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // The frame's width, measured before paint; null until then, while the stage stays hidden.
  const [frameWidth, setFrameWidth] = useState<number | null>(null);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new ResizeObserver(([entry]) => setFrameWidth(entry.contentRect.width));
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);
  const phone = useShellMobile();
  const stage = phone ? PHONE_STAGE : DESKTOP_STAGE;
  // On a phone the app's sidebar is a drawer over the page; the scene shows it closed, as the icon rail.
  const panelOpen = !phone;
  const scale = frameWidth === null ? 1 : frameWidth / stage.width;

  const collection: Collection = { id: "design-reading", name: t("intro.collection"), createdAt: day(1), pinnedItemIds: [] };
  const tags: Tag[] = [
    { id: "design-tag-type", name: t("intro.tagType"), createdAt: day(1) },
    { id: "design-tag-coast", name: t("intro.tagCoast"), createdAt: day(1) },
  ];
  const link: LinkItem = {
    id: "design-link", type: "link", title: t("intro.linkTitle"), url: SAMPLE_LINK,
    previewStatus: "ready", previewTitle: t("intro.linkTitle"), previewDescription: t("intro.linkDescription"),
    previewImageUrl: "", previewAssetId: COVER_ASSET, previewRetry: null, previewAttemptedAt: null,
    tagIds: ["design-tag-type"], collectionIds: [collection.id], createdAt: day(12), updatedAt: day(12),
  };
  const note: NoteItem = {
    id: "design-note", type: "note", title: t("intro.noteTitle"), content: t("intro.noteContent"),
    tagIds: ["design-tag-coast"], collectionIds: [], createdAt: day(14), updatedAt: day(14),
  };
  const markdown: DocumentItem = {
    id: "design-markdown", type: "document", format: "markdown", title: t("intro.markdownTitle"), sourceFileName: t("intro.markdownFile"),
    assetId: MARKDOWN_ASSET, noteContent: "", tagIds: [], collectionIds: [collection.id], createdAt: day(9), updatedAt: day(9),
  };
  const sample = { tagIds: [] as string[], collectionIds: [] as string[] };
  const coverLink = (id: string, key: "linkTwo" | "linkThree", asset: string, date: number, url: string): LinkItem => ({
    ...sample, id, type: "link", title: t(`intro.${key}Title`), url, previewStatus: "ready", previewTitle: t(`intro.${key}Title`),
    previewDescription: t(`intro.${key}Description`), previewImageUrl: "", previewAssetId: asset, previewRetry: null,
    previewAttemptedAt: null, createdAt: day(date), updatedAt: day(date),
  });
  const image = (id: string, key: "image" | "imageTwo", asset: string, date: number, tagIds: string[]): ImageItem => ({
    ...sample, id, type: "image", title: t(`intro.${key}Title`), sourceFileName: t(`intro.${key}File`), assetIds: [asset],
    sourceUrl: "", caption: "", tagIds, createdAt: day(date), updatedAt: day(date),
  });
  const video: VideoItem = {
    ...sample, id: "design-video", type: "video", title: t("intro.videoTitle"), noteContent: "", sourceFileName: t("intro.videoFile"),
    assetId: "design-video-silk", createdAt: day(10), updatedAt: day(10),
  };
  const noteTwo: NoteItem = {
    ...sample, id: "design-note-two", type: "note", title: t("intro.noteTwoTitle"), content: t("intro.noteTwoContent"),
    collectionIds: [collection.id], createdAt: day(6), updatedAt: day(6),
  };
  // Newest first, as the library sorts them; the grid lays them into three balanced columns.
  const items: Item[] = [
    note,
    image("design-image", "image", "design-image-coast", 13, ["design-tag-coast"]),
    link,
    coverLink("design-link-two", "linkTwo", "design-cover-reading", 11, "https://reader@reading-rooms.example/corners"),
    video,
    markdown,
    image("design-image-two", "imageTwo", "design-image-landscape", 8, []),
    coverLink("design-link-three", "linkThree", "design-cover-bookmarks", 7, "https://reader@studio-notes.example/bookmarks"),
    noteTwo,
  ];
  const trashed = t("intro.trashedTitle");
  const counts = countSidebarItems(items);
  const markdownContent = t("intro.markdownContent");
  const fixture = useMemo<LibraryFixture>(() => ({
    assetUrls: ASSET_URLS,
    documentPreviews: { [MARKDOWN_ASSET]: markdownContent },
  }), [markdownContent]);
  const tagSuggestions = tags.map(({ id, name }) => ({ id, name }));
  const collectionSuggestions = [{ id: collection.id, name: collection.name }];

  function renderItem(item: Item, placement?: MasonryPlacement) {
    return (
      <LibraryItem
        key={item.id}
        placement={placement}
        item={item}
        inspected={false}
        layoutMode="grid"
        openHref={`/items/${item.id}`}
        onOpenInspect={noop}
        onPreview={noop}
        tagNames={tags.filter((tag) => item.tagIds.includes(tag.id))}
        tagError={null}
        collections={item.collectionIds.includes(collection.id) ? collectionSuggestions : []}
        collectionError={null}
        onBrowseCollection={noop}
        onBrowseTag={noop}
        onRemoveTag={noop}
        editing={false}
        pendingDelete={false}
        mutationBusy={false}
        pendingMutation={null}
        editError={null}
        onSaveNote={noop}
        onSaveLink={noop}
        onSaveImage={noop}
        onSaveVideo={noop}
        onSaveDocument={noop}
        onCancelEdit={noop}
        onAddTag={noop}
        onAddCollection={noop}
        onClearCollection={noop}
        onStartEdit={noop}
        onStartDelete={noop}
        selected={false}
        selectionActive={false}
        onToggleSelect={noop}
        tagSuggestions={tagSuggestions}
        collectionSuggestions={collectionSuggestions}
        dragEnabled={false}
        isDragging={false}
        onItemDragStart={noop}
        onItemDragEnd={noop}
        pinVisible={false}
        pinned={false}
        onTogglePin={noop}
      />
    );
  }

  return (
    <figure className="flex flex-col gap-4 lg:-mx-6">
      <div ref={frameRef} role="img" aria-label={t("intro.sceneLabel")}
        className={`overflow-hidden rounded-panel border border-border-control ${phone ? "aspect-[13/30]" : "aspect-[8/5]"}`}>
        <div inert
          className={`relative isolate flex min-h-0 origin-top-left rtl:origin-top-right overflow-hidden bg-bg-shell py-2.5 pe-2.5 ${frameWidth === null ? "invisible" : ""}`}
          style={{ width: stage.width, height: stage.height, transform: `scale(${scale})` }}>
          <LibraryFixtureContext value={fixture}>
            <LibraryShell
              panelOpen={panelOpen}
              panelReady
              onPanelOpenChange={noop}
              browseCollectionId={null}
              browseUnsorted={false}
              trashCount={1}
              browseType={null}
              browseTagId={null}
              collections={[collection]}
              pinnedCollectionIds={[collection.id]}
              tags={tags}
              sidebarCounts={counts}
              dropTargetCollectionId={null}
              collectionManageError={null}
              dragError={null}
              mutationBusy={false}
              onGoHome={noop}
              onGoAll={noop}
              onGoUnsorted={noop}
              onGoCollection={noop}
              onGoTag={noop}
              onCollectionDragOver={noop}
              onCollectionDragLeave={noop}
              onCollectionDrop={noop}
              onRenameCollection={noop}
              onTogglePinnedCollection={noop}
              onMovePinnedCollection={noop}
              onDeleteCollection={noop}
              onDeleteTag={noop}
            />
            <div data-library-panel className="library-panel flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-bg-canvas shadow-panel">
              <LibraryTopBar
                headingRef={headingRef}
                title={library("allItems")}
                itemCount={items.length}
                searchQuery=""
                onSearchChange={noop}
                sort="newest"
                onSortChange={noop}
                layout="grid"
                onLayoutChange={noop}
                onListColumnsChange={noop}
                onPreview={noop}
                onExport={noop}
                typeFilter={null}
                typeCounts={counts}
                onTypeFilterChange={noop}
                tagFilterName={null}
                typeFilterName={null}
                onClearSearchFilter={noop}
                onClearTypeFilter={noop}
                onClearTagFilter={noop}
                onClearFilters={noop}
                panelOpen={panelOpen}
                onPanelOpenChange={noop}
                notice={<UndoNotice
                  message={library("movedToTrash", { count: 1, label: isolate(trashed) })}
                  undoLabel={library("undoMoveToTrash", { count: 1, label: trashed })}
                  busy={false}
                  paused
                  onUndo={noop}
                  onDismiss={noop}
                />}
              />
              <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                <ScrollPanel className="min-h-0 min-w-0 flex-1" viewportRef={scrollRef}
                  viewportClassName="scroll-fade px-3 pb-6 sm:px-6 [--scroll-fade-edge-opacity:0.35]">
                  <LibraryStartupContent loading={false} layout="grid" columns="auto" kind="items">
                    <LibraryMainGrid
                      visibleItems={items}
                      scopeKey="design-intro"
                      layout="grid"
                      scrollRef={scrollRef}
                      empty={null}
                      renderItem={renderItem}
                      selectedIds={NO_SELECTION}
                      onSelectIds={noop}
                      onOpenItem={noop}
                    />
                  </LibraryStartupContent>
                </ScrollPanel>
              </div>
            </div>
          </LibraryFixtureContext>
        </div>
      </div>
      <figcaption className="text-center text-xs text-text-secondary">{t("intro.sceneCaption")}</figcaption>
    </figure>
  );
}
