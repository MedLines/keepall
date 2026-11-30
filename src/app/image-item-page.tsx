"use client";

import { ScrollPanel } from "@/components/ui/scroll-panel";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { clampImageSlideIndex, assertLocalImageFile, ImageValidationError, type ImageItem } from "@/domain/image";
import {
  resolveItemCollections,
  resolveItemTags,
} from "@/domain/item";
import { CollectionValidationError, type Collection } from "@/domain/collection";
import { TagValidationError, type Tag } from "@/domain/tag";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { createCollection, listCollections } from "@/persistence/collections";
import {
  appendImageAssetsToItem,
  assignCollectionToItem,
  clearCollectionOnItem,
  assignTagToItem,
  deleteItem,
  getItem,
  removeImageAssetAtIndex,
  replaceImageAssetAtIndex,
  unassignTagFromItem,
  updateImage,
} from "@/persistence/items";
import { createTag, listTags } from "@/persistence/tags";
import {
  ImageItemEditDialog,
  type ImageDetailsDraft,
} from "./item-edit-dialog";
import { ItemLibraryDetails } from "./item-library-details";
import { ItemOrganizerDrawer } from "./item-organizer-drawer";
import { ITEMS_CHANGED_EVENT } from "./items-events";
import { LibraryItemMedia } from "./library-item-media";
import { ItemViewTransition } from "./item-view-transition";
import { NoteContent } from "./note-content";
import { VerticalImageGallery } from "./vertical-image-gallery";
import { ImageToolsPanel } from "./image-tools-panel";
import { CurrentImageMenu } from "./image-actions-menu";
import { ItemPageHeader } from "./item-page-header";
import { ItemMediaFrame } from "./item-media-frame";
import { FocusedImageViewer, MediaViewerTrigger } from "./focused-image-viewer";
import { ItemPageLoading } from "./library-loading-content";
import { ITEM_DETAILS_POSITION, ITEM_MEDIA_HEIGHT, ITEM_PAGE_GRID, ITEM_PAGE_SCROLL } from "./item-page-styles";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  PlusIcon,
} from "@/components/ui/icons";

type LoadState =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "error" }
  | {
      status: "ready";
      item: ImageItem;
      tags: Tag[];
      collections: Collection[];
    };

import type { ItemNavigationSnapshot } from "./item-navigation-snapshot";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Button, buttonClassName, iconButtonClassName } from "@/components/ui/button";
import { useTranslations } from "@/i18n/use-translations";
import { useItemErrorMessage } from "./item-error-message";
import { useItemTitles } from "./use-item-titles";
import { inlineArrowStep } from "@/lib/reading-direction";
import { isolate } from "@/i18n/bidi";

type Props = {
  itemId: string;
  returnHref: string;
  initialSnapshot?: ItemNavigationSnapshot;
};

const MAX_VISIBLE_GALLERY_PREVIEWS = 15;
type GalleryMode = "slides" | "scroll";

export function ImageItemPage({ itemId, returnHref, initialSnapshot }: Props) {
  const titles = useItemTitles();
  const t = useTranslations("ImageItemPage");
  const itemError = useItemErrorMessage();
  const router = useRouter();
  const [loadState, setLoadState] = useState<LoadState>(() => initialSnapshot?.item.id === itemId && initialSnapshot.item.type === "image"
    ? { status: "ready", item: initialSnapshot.item, tags: initialSnapshot.tags, collections: initialSnapshot.collections }
    : { status: "loading" });
  const [slide, setSlide] = useState(() => initialSnapshot?.item.type === "image" && initialSnapshot.previewImageAssetId
    ? Math.max(0, initialSnapshot.item.assetIds.indexOf(initialSnapshot.previewImageAssetId)) : 0);
  const [galleryMode, setGalleryMode] = useState<GalleryMode>("slides");
  const [viewerOpen, setViewerOpen] = useState(false);
  const [galleryMutation, setGalleryMutation] = useState<
    "add" | "replace" | "remove" | null
  >(null);
  const [galleryError, setGalleryError] = useState<string | null>(null);
  const [removeImageOpen, setRemoveImageOpen] = useState(false);
  const [removeImageError, setRemoveImageError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [organizerOpen, setOrganizerOpen] = useState(false);
  const [organizerSide, setOrganizerSide] = useState<"left" | "right">("right");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [actionMutation, setActionMutation] = useState<
    "edit" | "tag" | "collection" | "delete" | null
  >(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [tagError, setTagError] = useState<string | null>(null);
  const [collectionError, setCollectionError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const readSnapshot = useCallback(async (): Promise<LoadState> => {
    try {
      const [item, tags, collections] = await Promise.all([
        getItem(itemId),
        listTags(),
        listCollections(),
      ]);
      if (!item || item.type !== "image") {
        return { status: "missing" };
      }
      return { status: "ready", item, tags, collections };
    } catch {
      return { status: "error" };
    }
  }, [itemId]);

  useEffect(() => {
    let cancelled = false;
    const applySnapshot = (next: LoadState) => {
      if (cancelled) return;
      setLoadState(next);
      if (next.status === "ready") {
        setSlide((current) => clampImageSlideIndex(next.item.assetIds, current));
      }
    };
    void readSnapshot().then(applySnapshot);
    const reload = () => void readSnapshot().then(applySnapshot);
    window.addEventListener(ITEMS_CHANGED_EVENT, reload);
    return () => {
      cancelled = true;
      window.removeEventListener(ITEMS_CHANGED_EVENT, reload);
    };
  }, [readSnapshot]);

  useLayoutEffect(() => {
    if (
      loadState.status !== "ready" ||
      loadState.item.assetIds.length < 2 || viewerOpen || galleryMode === "scroll" ||
      editOpen || organizerOpen || removeImageOpen || deleteOpen
    ) return;

    const assetIds = loadState.item.assetIds;
    function onKeyDown(event: KeyboardEvent) {
      if (
        (event.key !== "ArrowLeft" && event.key !== "ArrowRight") ||
        event.altKey || event.ctrlKey || event.metaKey ||
        (event.target instanceof Element &&
          event.target.closest("input, textarea, select, [contenteditable='true'], [role='menu'], [data-image-tools]"))
      ) return;

      event.preventDefault();
      const direction = inlineArrowStep(event.key);
      setSlide((current) => clampImageSlideIndex(assetIds, current + direction));
    }

    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [loadState, viewerOpen, galleryMode, editOpen, organizerOpen, removeImageOpen, deleteOpen]);

  async function addImages(files: File[]) {
    if (loadState.status !== "ready" || galleryMutation || files.length === 0) {
      return;
    }
    setGalleryMutation("add");
    setGalleryError(null);
    try {
      const uploads = [];
      for (const file of files) {
        assertLocalImageFile(file);
        uploads.push({
          bytes: new Uint8Array(await file.arrayBuffer()),
          mimeType: file.type || "application/octet-stream",
        });
      }
      const updated = await appendImageAssetsToItem(itemId, uploads);
      setLoadState({ ...loadState, item: updated });
      setSlide(updated.assetIds.length - 1);
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch (caught) {
      setGalleryError(
        caught instanceof ImageValidationError
          ? t("addImagesInvalid", { message: itemError(caught) })
          : t("addImagesFailed"),
      );
    } finally {
      setGalleryMutation(null);
    }
  }

  async function replaceImage(file: File, index = slide) {
    if (loadState.status !== "ready" || galleryMutation) {
      return;
    }
    const currentSlide = clampImageSlideIndex(loadState.item.assetIds, index);
    setGalleryMutation("replace");
    setGalleryError(null);
    try {
      assertLocalImageFile(file);
      const updated = await replaceImageAssetAtIndex(itemId, currentSlide, {
        bytes: new Uint8Array(await file.arrayBuffer()),
        mimeType: file.type || "application/octet-stream",
      });
      setLoadState({ ...loadState, item: updated });
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch (caught) {
      setGalleryError(
        caught instanceof ImageValidationError
          ? itemError(caught)
          : t("replaceFailed"),
      );
    } finally {
      setGalleryMutation(null);
    }
  }

  async function removeCurrentImage() {
    if (loadState.status !== "ready" || galleryMutation) {
      return;
    }
    const currentSlide = clampImageSlideIndex(loadState.item.assetIds, slide);
    setGalleryMutation("remove");
    setRemoveImageError(null);
    try {
      const updated = await removeImageAssetAtIndex(itemId, currentSlide);
      setLoadState({ ...loadState, item: updated });
      setSlide(clampImageSlideIndex(updated.assetIds, currentSlide));
      setRemoveImageOpen(false);
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch (caught) {
      setRemoveImageError(
        caught instanceof ImageValidationError
          ? itemError(caught)
          : t("removeFailed"),
      );
    } finally {
      setGalleryMutation(null);
    }
  }

  function applyItemUpdate(item: ImageItem) {
    setLoadState((current) =>
      current.status === "ready" ? { ...current, item } : current,
    );
    window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
  }

  async function saveDetails(draft: ImageDetailsDraft) {
    if (actionMutation) return;
    setActionMutation("edit");
    setEditError(null);
    try {
      const updated = await updateImage(itemId, draft);
      applyItemUpdate(updated);
      setEditOpen(false);
    } catch (caught) {
      setEditError(
        caught instanceof ImageValidationError
          ? itemError(caught)
          : t("saveDetailsFailed"),
      );
    } finally {
      setActionMutation(null);
    }
  }

  async function addTag(name: string) {
    if (actionMutation) return;
    setActionMutation("tag");
    setTagError(null);
    try {
      const tag = await createTag({ name });
      const updated = await assignTagToItem(itemId, tag.id);
      if (updated.type !== "image") throw new Error("Image not found");
      setLoadState((current) =>
        current.status === "ready"
          ? {
              ...current,
              item: updated,
              tags: current.tags.some((entry) => entry.id === tag.id)
                ? current.tags
                : [...current.tags, tag],
            }
          : current,
      );
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch (caught) {
      setTagError(
        caught instanceof TagValidationError
          ? itemError(caught)
          : t("addTagFailed"),
      );
    } finally {
      setActionMutation(null);
    }
  }

  async function removeTag(tagId: string) {
    if (actionMutation) return;
    setActionMutation("tag");
    setTagError(null);
    try {
      const updated = await unassignTagFromItem(itemId, tagId);
      if (updated.type !== "image") throw new Error("Image not found");
      applyItemUpdate(updated);
    } catch {
      setTagError(t("removeTagFailed"));
    } finally {
      setActionMutation(null);
    }
  }

  async function moveToUnsorted() {
    if (actionMutation) return;
    setActionMutation("collection");
    setCollectionError(null);
    try {
      const updated = await clearCollectionOnItem(itemId);
      if (updated.type !== "image") throw new Error("Item not found");
      applyItemUpdate(updated);
    } catch {
      setCollectionError(t("moveToUnsortedFailed"));
    } finally {
      setActionMutation(null);
    }
  }

  async function moveToCollection(name: string) {
    if (actionMutation) return;
    setActionMutation("collection");
    setCollectionError(null);
    try {
      const collection = await createCollection({ name });
      const updated = await assignCollectionToItem(itemId, collection.id);
      if (updated.type !== "image") throw new Error("Image not found");
      setLoadState((current) =>
        current.status === "ready"
          ? {
              ...current,
              item: updated,
              collections: current.collections.some(
                (entry) => entry.id === collection.id,
              )
                ? current.collections
                : [...current.collections, collection],
            }
          : current,
      );
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch (caught) {
      setCollectionError(
        caught instanceof CollectionValidationError
          ? itemError(caught)
          : t("moveFailed"),
      );
    } finally {
      setActionMutation(null);
    }
  }

  async function confirmDelete() {
    if (actionMutation) return;
    setActionMutation("delete");
    setDeleteError(null);
    try {
      await deleteItem(itemId);
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
      router.push(returnHref);
    } catch {
      setDeleteError(t("trashFailed"));
    } finally {
      setActionMutation(null);
    }
  }

  if (loadState.status === "loading") {
    return <ItemPageLoading returnHref={returnHref} />;
  }

  if (loadState.status === "error") {
    return (
      <ItemPageMessage
        title={t("loadErrorTitle")}
        message={t("loadErrorMessage")}
        returnHref={returnHref}
      />
    );
  }

  if (loadState.status === "missing") {
    return (
      <ItemPageMessage
        title={t("missingTitle")}
        message={t("missingMessage")}
        returnHref={returnHref}
      />
    );
  }

  return (
    <>
      <ImageWorkspace
        key={loadState.item.id}
        loadingReveal={!initialSnapshot}
        item={loadState.item}
        tags={loadState.tags}
        collections={loadState.collections}
        returnHref={returnHref}
        slide={slide}
        galleryMode={galleryMode}
        onGalleryModeChange={setGalleryMode}
        readingPaused={viewerOpen || editOpen || organizerOpen || removeImageOpen || deleteOpen || galleryMutation !== null}
        viewerOpen={viewerOpen}
        onSlideChange={setSlide}
        onViewerOpenChange={setViewerOpen}
        galleryMutation={galleryMutation}
        galleryError={galleryError}
        actionBusy={actionMutation !== null || galleryMutation !== null}
        onAddImages={(files) => void addImages(files)}
        onReplaceImage={(file, index) => void replaceImage(file, index)}
        onRemoveImage={() => {
          setRemoveImageError(null);
          setRemoveImageOpen(true);
        }}
        onEdit={() => {
          setEditError(null);
          setEditOpen(true);
        }}
        onOrganize={() => {
          setTagError(null);
          setCollectionError(null);
          setOrganizerSide(
            document.documentElement.dir === "rtl" ? "left" : "right",
          );
          setOrganizerOpen(true);
        }}
        onDelete={() => {
          setDeleteError(null);
          setDeleteOpen(true);
        }}
      />

      {editOpen ? (
        <ImageItemEditDialog
          item={loadState.item}
          open
          busy={actionMutation === "edit"}
          error={editError}
          onSave={(draft) => void saveDetails(draft)}
          onOpenChange={setEditOpen}
        />
      ) : null}

      <ItemOrganizerDrawer
        open={organizerOpen}
        onOpenChange={setOrganizerOpen}
        side={organizerSide}
        itemTitle={titles.actionLabel(loadState.item)}
        tags={resolveItemTags(
          loadState.item,
          new Map(loadState.tags.map((tag) => [tag.id, tag])),
        )}
        collections={resolveItemCollections(
          loadState.item,
          new Map(
            loadState.collections.map((collection) => [collection.id, collection]),
          ),
        )}
        tagSuggestions={loadState.tags.filter(
          (tag) => !loadState.item.tagIds.includes(tag.id),
        )}
        collectionSuggestions={loadState.collections.filter(
          (collection) =>
            !loadState.item.collectionIds.includes(collection.id),
        )}
        disabled={actionMutation !== null}
        pendingTag={actionMutation === "tag"}
        pendingCollection={actionMutation === "collection"}
        tagError={tagError}
        collectionError={collectionError}
        onAddTag={(name) => void addTag(name)}
        onRemoveTag={(tagId) => void removeTag(tagId)}
        onMoveToCollection={(name) => void moveToCollection(name)}
        onMoveToUnsorted={() => void moveToUnsorted()}
      />

      <ConfirmDialog
        open={removeImageOpen}
        title={t("removeImageTitle")}
        description={t("removeImageDescription", { index: clampImageSlideIndex(loadState.item.assetIds, slide) + 1, title: isolate(titles.actionLabel(loadState.item)) })}
        confirmLabel={t("removeImageConfirm")}
        pendingLabel={t("removing")}
        busy={galleryMutation === "remove"}
        error={removeImageError}
        onConfirm={() => void removeCurrentImage()}
        onOpenChange={(open) => {
          setRemoveImageOpen(open);
          if (!open) setRemoveImageError(null);
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        title={t("trashTitle")}
        description={t("trashDescription", { title: isolate(titles.actionLabel(loadState.item)) })}
        confirmLabel={t("trashConfirm")}
        pendingLabel={t("moving")}
        busy={actionMutation === "delete"}
        error={deleteError}
        onConfirm={() => void confirmDelete()}
        onOpenChange={(open) => {
          setDeleteOpen(open);
          if (!open) setDeleteError(null);
        }}
      />
    </>
  );
}

function ItemPageMessage({
  title,
  message,
  returnHref,
}: {
  title?: string;
  message: string;
  returnHref?: string;
}) {
  const t = useTranslations("ImageItemPage");
  return (
    <main className="grid min-h-dvh place-items-center bg-bg-shell p-5">
      <section className="library-panel w-full max-w-lg bg-bg-surface p-8 text-center shadow-panel">
        {title ? <h1 className="text-2xl font-semibold" dir="auto">{title}</h1> : null}
        <p className={title ? "mt-3 text-sm text-text-secondary" : "text-sm text-text-secondary"}>{message}</p>
        {returnHref ? (
          <Link className={buttonClassName({ size: "lg", className: "mt-6" })} href={returnHref}>
            {t("returnToLibrary")}
          </Link>
        ) : null}
      </section>
    </main>
  );
}

function ImageWorkspace({
  loadingReveal,
  item,
  tags,
  collections,
  returnHref,
  slide,
  galleryMode,
  onGalleryModeChange,
  readingPaused,
  viewerOpen,
  onSlideChange,
  onViewerOpenChange,
  galleryMutation,
  galleryError,
  actionBusy,
  onAddImages,
  onReplaceImage,
  onRemoveImage,
  onEdit,
  onOrganize,
  onDelete,
}: {
  loadingReveal: boolean;
  item: ImageItem;
  tags: Tag[];
  collections: Collection[];
  returnHref: string;
  slide: number;
  galleryMode: GalleryMode;
  onGalleryModeChange: (mode: GalleryMode) => void;
  readingPaused: boolean;
  viewerOpen: boolean;
  onSlideChange: (slide: number) => void;
  onViewerOpenChange: (open: boolean) => void;
  galleryMutation: "add" | "replace" | "remove" | null;
  galleryError: string | null;
  actionBusy: boolean;
  onAddImages: (files: File[]) => void;
  onReplaceImage: (file: File, index: number) => void;
  onRemoveImage: () => void;
  onEdit: () => void;
  onOrganize: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations("ImageItemPage");
  const addInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const replacementIndex = useRef<number | null>(null);
  const scrollRef = useRef<HTMLElement>(null);
  const galleryListRef = useRef<HTMLOListElement>(null);
  const readingPosition = useRef<{ assetId: string; offset: number } | null>(null);
  const viewerStartAsset = useRef<string | null>(null);
  const gallerySignature = item.assetIds.join(",");
  const previousView = useRef({ galleryMode, viewerOpen, gallerySignature });
  const currentSlide = clampImageSlideIndex(item.assetIds, slide);
  const currentAssetId = item.assetIds[currentSlide] ?? null;
  const title = item.title.trim();
  const tagsById = useMemo(
    () => new Map(tags.map((tag) => [tag.id, tag])),
    [tags],
  );
  const collectionsById = useMemo(
    () => new Map(collections.map((collection) => [collection.id, collection])),
    [collections],
  );
  const itemTags = resolveItemTags(item, tagsById);
  const itemCollections = resolveItemCollections(item, collectionsById);

  function preserveScrollAnchor() {
    const row = galleryListRef.current?.children[currentSlide];
    const container = scrollRef.current;
    const top = row?.getBoundingClientRect().top ?? 0;
    // A nearby original may be much taller than its unloaded placeholder.
    return () => {
      if (container && row?.isConnected) container.scrollTop += row.getBoundingClientRect().top - top;
    };
  }

  function rememberReadingPosition() {
    if (galleryMode !== "scroll" || readingPaused) return;
    const container = scrollRef.current;
    const rows = galleryListRef.current?.children;
    if (!container || !rows?.length) return;
    const readingLine = container.getBoundingClientRect().top + 12;
    const atBottom = container.scrollHeight - container.clientHeight - container.scrollTop <= 1;
    const row = (atBottom ? null : Array.from(rows).find(row => row.getBoundingClientRect().bottom > readingLine)) ?? rows[rows.length - 1];
    const index = Number(row.getAttribute("data-gallery-index"));
    readingPosition.current = { assetId: item.assetIds[index], offset: Math.max(0, readingLine - row.getBoundingClientRect().top) };
    if (index !== currentSlide) onSlideChange(index);
  }

  useLayoutEffect(() => {
    const previous = previousView.current;
    previousView.current = { galleryMode, viewerOpen, gallerySignature };
    const switched = previous.galleryMode !== galleryMode;
    const closedViewer = previous.viewerOpen && !viewerOpen;
    const changedImages = previous.gallerySignature !== gallerySignature;
    const container = scrollRef.current;
    if (!container || (!switched && !closedViewer && !changedImages)) return;
    if (galleryMode === "slides") {
      if (switched) container.scrollTop = 0;
      return;
    }
    const saved = readingPosition.current;
    if (closedViewer && viewerStartAsset.current === currentAssetId) return;
    const row = galleryListRef.current?.children[currentSlide];
    if (!row) return;
    const offset = saved?.assetId === currentAssetId ? saved.offset : 0;
    container.scrollTop += row.getBoundingClientRect().top - container.getBoundingClientRect().top - 12 + offset;
  }, [galleryMode, viewerOpen, currentSlide, currentAssetId, gallerySignature]);

  const galleryControls = (
    <div className="grid gap-2">
      <SegmentedControl
        label={t("galleryView")}
        className="h-11 w-full bg-bg-control"
        thumbClassName="h-10"
        value={galleryMode}
        onChange={onGalleryModeChange}
        choices={[
          { value: "slides", label: t("slides"), ariaLabel: t("slidesView") },
          { value: "scroll", label: t("scroll"), ariaLabel: t("scrollView") },
        ]}
      />
    </div>
  );

  return (
    <div className={`${loadingReveal ? "item-startup-content" : ""} h-full overflow-hidden bg-bg-canvas`}>
      <div className="flex size-full flex-col">
        <ItemPageHeader returnHref={returnHref} title={title || t("untitled")} sourceUrl={item.sourceUrl} titleAsHeading />

        <ScrollPanel role="main" className="min-h-0 flex-1" viewportRef={node => { scrollRef.current = node; }}
          viewportClassName={`${ITEM_PAGE_SCROLL} scroll-fade scroll-fade-6 [--scroll-fade-t-size:0px] [--scroll-fade-edge-opacity:0.5]`}
          viewportProps={{ onScroll: rememberReadingPosition, "data-testid": "item-page-scroll" }}>
          <div className={`${ITEM_PAGE_GRID} ${ITEM_MEDIA_HEIGHT}`}>
                <input
                  ref={addInputRef}
                  className="sr-only"
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
                  aria-label={t("chooseImages")}
                  onChange={(event) => {
                    const files = event.target.files;
                    if (files?.length) onAddImages(Array.from(files));
                    event.target.value = "";
                  }}
                />
                <input
                  ref={replaceInputRef}
                  className="sr-only"
                  type="file"
                  accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
                  aria-label={t("chooseReplacement")}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) onReplaceImage(file, replacementIndex.current ?? currentSlide);
                    replacementIndex.current = null;
                    event.target.value = "";
                  }}
                />
            <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            <section className="relative row-start-1 flex min-w-0 flex-col gap-3" aria-label={t("gallery")}>
              {galleryMode === "slides" && currentAssetId ? (
              <ImageToolsPanel key={currentAssetId} item={item} assetId={currentAssetId} slide={currentSlide} disabled={actionBusy}>
              <ItemViewTransition itemId={item.id} assetId={currentAssetId ?? ""} source={false}>
              <ItemMediaFrame className="image-viewer-canvas">
                <div className="pointer-events-none absolute inset-4 z-10 flex items-start justify-end">
                  <CurrentImageMenu
                    busy={galleryMutation !== null}
                    canRemove={item.assetIds.length > 1}
                    onReplace={() => { replacementIndex.current = currentSlide; replaceInputRef.current?.click(); }}
                    onRemove={onRemoveImage}
                  />
                </div>
                <MediaViewerTrigger item={item} assetId={currentAssetId} label={t("viewFullScreen")} onOpen={() => onViewerOpenChange(true)} />
                {item.assetIds.length > 1 ? (
                  <>
                    {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- floats over the image on an opaque, blurred surface no IconButton variant has */}
                    <button
                      // eslint-disable-next-line keepall/button-class -- floats over the image, so it needs an opaque, blurred surface that no variant has
                      className={iconButtonClassName({ size: "lg", className: "absolute start-4 top-1/2 z-10 -translate-y-1/2 bg-bg-surface/95 backdrop-blur-sm" })}
                      type="button"
                      aria-label={t("previousImage")}
                      disabled={currentSlide === 0}
                      onClick={() => onSlideChange(currentSlide - 1)}
                    >
                      <ArrowLeftIcon />
                    </button>
                    {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- floats over the image on an opaque, blurred surface no IconButton variant has */}
                    <button
                      // eslint-disable-next-line keepall/button-class -- floats over the image, so it needs an opaque, blurred surface that no variant has
                      className={iconButtonClassName({ size: "lg", className: "absolute end-4 top-1/2 z-10 -translate-y-1/2 bg-bg-surface/95 backdrop-blur-sm" })}
                      type="button"
                      aria-label={t("nextImage")}
                      disabled={currentSlide === item.assetIds.length - 1}
                      onClick={() => onSlideChange(currentSlide + 1)}
                    >
                      <ArrowRightIcon />
                    </button>
                  </>
                ) : null}
              </ItemMediaFrame>
              </ItemViewTransition>

                <GalleryControls
                  item={item}
                  currentSlide={currentSlide}
                  onSlideChange={onSlideChange}
                />
              </ImageToolsPanel>
              ) : null}
              {galleryMode === "scroll" ? <VerticalImageGallery
                item={item}
                active
                busy={galleryMutation !== null}
                toolsDisabled={actionBusy}
                onReplace={index => { replacementIndex.current = index; onSlideChange(index); replaceInputRef.current?.click(); }}
                onRemove={index => { onSlideChange(index); onRemoveImage(); }}
                listRef={galleryListRef}
                scrollRef={scrollRef}
                preserveScrollAnchor={preserveScrollAnchor}
                onOpen={(index) => {
                  viewerStartAsset.current = item.assetIds[index];
                  onSlideChange(index);
                  onViewerOpenChange(true);
                }}
              /> : null}
              {galleryMode === "scroll" ? (
                <div className="sticky bottom-0 z-10 flex justify-end bg-bg-canvas py-3">
                  <ImageCount current={currentSlide + 1} total={item.assetIds.length} />
                </div>
              ) : null}
              {galleryError ? <p className="text-sm text-text-danger" role="alert">{galleryError}</p> : null}
            </section>

            {item.caption ? (
              <article
                className="mt-8 w-full border-t border-border-control pb-20 pt-8 sm:mt-10 sm:pb-24 sm:pt-10"
                aria-labelledby="image-notes-heading"
              >
                <h2 id="image-notes-heading" className="text-2xl font-semibold leading-tight text-text-primary">
                  {t("notes")}
                </h2>
                <NoteContent content={item.caption} format={item.captionFormat === "markdown" ? "markdown" : "plain"} className="mt-5 text-text-primary" />
              </article>
            ) : null}
            </div>

            <ItemLibraryDetails
              label={t("details")}
              controls={galleryControls}
              summary={{ label: t("contents"), value: item.caption?.trim() ? t("contentsWithNotes", { count: item.assetIds.length }) : t("contentsWithoutNotes", { count: item.assetIds.length }) }}
              collections={itemCollections}
              tags={itemTags}
              createdAt={item.createdAt}
              updatedAt={item.updatedAt}
              sourceFileName={item.sourceFileName}
              className={`${ITEM_DETAILS_POSITION} max-lg:row-start-2 lg:min-h-(--item-viewer-height)`}
              disabled={actionBusy}
              onOrganize={onOrganize}
              onEdit={onEdit}
              onDelete={onDelete}
              mediaAction={
                <Button className="min-w-0" aria-label={galleryMutation === "add" ? t("addingImages") : t("addImages")} disabled={galleryMutation !== null} onClick={() => addInputRef.current?.click()}>
                  <PlusIcon />
                  <span>{galleryMutation === "add" ? t("adding") : t("addImages")}</span>
                </Button>
              }
            />
          </div>
        </ScrollPanel>
      </div>

      <FocusedImageViewer
        item={item}
        assetId={currentAssetId}
        assetIds={item.assetIds}
        open={viewerOpen}
        currentSlide={currentSlide}
        onOpenChange={onViewerOpenChange}
        onSlideChange={onSlideChange}
      />
    </div>
  );
}

function ImageCount({ current, total, className = "" }: { current: number; total: number; className?: string }) {
  const t = useTranslations("ImageItemPage");
  return (
    <span className={`inline-flex h-12 min-w-16 shrink-0 items-center justify-center rounded-control-xl border border-border-control bg-bg-control px-3 tabular-nums [corner-shape:var(--corner-shape-panel)] ${className}`} aria-label={t("currentImage")} title={t("position", { current, total })}>
      <span className="sr-only">{t("position", { current, total })}</span>
      <span aria-hidden="true" className="flex items-baseline gap-1.5 text-sm">
        <span className="font-semibold text-text-primary">{current}</span>
        <span className="text-text-secondary">/</span>
        <span className="font-medium text-text-secondary">{total}</span>
      </span>
    </span>
  );
}

function GalleryControls({
  item,
  currentSlide,
  onSlideChange,
}: {
  item: ImageItem;
  currentSlide: number;
  onSlideChange: (slide: number) => void;
}) {
  const t = useTranslations("ImageItemPage");
  const slideCount = item.assetIds.length;
  const visibleCount = Math.min(slideCount, MAX_VISIBLE_GALLERY_PREVIEWS);
  const firstVisibleSlide = Math.max(
    0,
    Math.min(
      currentSlide - Math.floor(visibleCount / 2),
      slideCount - visibleCount,
    ),
  );
  const visibleSlides = Array.from(
    { length: visibleCount },
    (_, index) => firstVisibleSlide + index,
  );

  return (
    <nav className="flex h-14 min-w-0 shrink-0 items-center gap-3" aria-label={t("slidesNavigation")}>
      {slideCount > 1 ? <div className="ui-scrollbar-hidden scroll-fade-x flex min-w-0 flex-1 items-center justify-start gap-1 overflow-x-auto p-1 sm:gap-2">
        {visibleSlides.map((index) => (
          // oxlint-disable-next-line design-system/no-rebuilt-primitives -- a gallery thumbnail is the hit area, not a button control
          <button
            key={index}
            type="button"
            className={`control-shape-none h-12 min-w-6 flex-1 overflow-hidden rounded-control-xl border p-0.5 [corner-shape:var(--corner-shape-panel)] sm:min-w-10 sm:max-w-16 ${index === currentSlide ? "border-border-selected bg-bg-selected" : "border-border-control bg-bg-control"}`}
            aria-label={t("showImage", { index: index + 1 })}
            aria-current={index === currentSlide ? "true" : undefined}
            onClick={() => onSlideChange(index)}
          >
            <LibraryItemMedia
              item={item}
              variant="card"
              assetId={item.assetIds[index]}
              compact
              className="[corner-shape:var(--corner-shape-panel)]"
            />
          </button>
        ))}
      </div> : null}
      <ImageCount current={currentSlide + 1} total={slideCount} className="ms-auto" />
    </nav>
  );
}
