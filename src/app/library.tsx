"use client";

import { useSearchAnalytics } from "./use-search-analytics";
import { prepareItemNavigation } from "./item-navigation-snapshot";
import { ScrollPanel } from "@/components/ui/primitives/scroll-panel";
import { backfillPreviewLayouts, loadPreviewLayouts } from "@/persistence/preview-layouts";
import { LibraryStartupContent } from "./library-loading-content";
import { LibraryLayoutTransition, transitionLibraryLayout } from "./item-view-transition";

import { BackupStatusNotice } from "./backup-status-notice";
import {
  type DragEvent,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  CollectionValidationError,
  isItemPinnedInCollection,
  type Collection,
} from "@/domain/collection";
import { buildOrganizationPreviews } from "@/domain/organization-preview";
import {
  itemInCollection,
  resolveItemCollectionNames,
  resolveItemCollections,
  resolveItemTags,
  type Item,
} from "@/domain/item";
import {
  libraryViewHref,
  mergeLibraryViewState,
  parseLibraryItemLink,
  parseLibraryViewState,
  sortLibraryItems,
  type LibraryViewState,
} from "@/domain/library-view";
import { LinkValidationError } from "@/domain/link";
import { assertLocalImageFile } from "@/domain/image";
import { NoteConflictError, NoteImageMissingError, NoteValidationError, type NoteItem, type NoteText } from "@/domain/note";
import { normalizeSearchQuery } from "@/domain/search";
import { SEARCH_SCOPE_MARKER } from "./card-heights";
import { TagValidationError, normalizeTagName, type Tag } from "@/domain/tag";
import { orderCollectionsByPins } from "@/domain/library-preferences";
import {
  createCollection,
  deleteCollection,
  deleteCollections,
  listCollections,
  pinItemInCollection,
  renameCollection,
  unpinItemInCollection,
  type CollectionDeleteDestination,
} from "@/persistence/collections";
import {
  appendImageAssetsToItem,
  assignCollectionToItem,
  clearCollectionOnItem,
  clearCollectionsOnItems,
  assignTagToItem,
  deleteItem,
  restoreItems,
  getItem,
  getLibraryRevision,
  loadLibrary,
  replaceImageAssetAtIndex,
  unassignTagFromItem,
  updateImage,
  updateLink,
  saveNoteWithImages,
} from "@/persistence/items";
import { createTag, deleteTag, deleteTags } from "@/persistence/tags";
import { updateVideoDetails } from "@/persistence/videos";
import { DocumentValidationError } from "@/domain/document";
import { updateDocument } from "@/persistence/documents";
import {
  movePinnedCollectionBefore,
  pinCollection,
  unpinCollection,
} from "@/persistence/library-preferences";
import { ConfirmDialog } from "@/components/ui/composed/confirm-dialog";
import { CollectionDeleteOptions } from "./collection-delete-options";
import { ITEMS_CHANGED_EVENT, enrichChangedItemId, isEnrichItemsChanged, PREVIEW_WELCOME_EVENT, type PreviewWelcomeDetail } from "./items-events";
import { enrichLinkPreview } from "./enrich-link-preview";
import {
  buildLibraryBrowseIndexes,
  filterAndSortLibraryItems,
  replaceItemInBrowseIndexes,
} from "./library-browse-index";
import {
  markLibraryNavScopeChange,
  measureLibraryNavScopeCommit,
} from "./library-nav-profile";
import {
  LibraryNavigationProvider,
} from "./library-navigation";
import { useLibraryTrashActions } from "./library-trash-actions";
import { useDocumentSearch } from "./use-document-search";
import { LibraryShell } from "./library-shell";
import { countSidebarItems } from "./library-sidebar-counts";
import { LibraryMainGrid, type LibraryPreviewHandle } from "./library-main-grid";
import { LibraryOrganizationOverview } from "./library-organization-overview";
import { setCaptureCollectionName } from "./capture-events";
import type { MasonryPlacement } from "./library-masonry";
import {
  pausePreviewEnrichForNavigation,
  resumePreviewWelcomeBatch,
  setViewportPreviewEnrichEnabled,
  startPreviewWelcomeBatch,
  subscribePreviewEnrichProgress,
  type PreviewEnrichProgress,
} from "./preview-enrich-coordinator";
import { Button, buttonClassName } from "@/components/ui/primitives/button";
import { wakeLinkPreviewRetries } from "./wake-link-preview-retries";
import { LibraryItem, type PendingMutation } from "./library-item";
import { LibraryInspect } from "./library-inspect";
import { type BulkPanel } from "./library-bulk-bar";
import { LibraryTopBar } from "./library-top-bar";
import { useDocumentTitle } from "./document-title";
import { UndoNotice } from "./undo-notice";
import { useLibrarySampleItems } from "./library-sample-items";
import { startNotice, useLibraryBookmarksImport } from "./library-bookmarks-import";
import { isSampleItemId } from "@/domain/sample-items";
import { ContextPackDialog, type ContextPackRequest } from "./context-pack-dialog";
import { contextPackSourceForSelection, contextPackSourceForView } from "@/domain/context-pack-view";
import Link from "next/link";
import { UnsortedReview } from "./unsorted-review";
import { useAgentReviewOffer } from "./use-agent-review-offer";
import { LibraryEmptyState, getEmptyStateKind, entireLibrarySearch } from "./library-empty-state";
import { useTranslations, type Translations } from "@/i18n/use-translations";
import { useItemErrorMessage } from "./item-error-message";
import { useLibraryTypeAlternatives, useLibraryTypeLabel } from "./use-library-type-label";
import { isShellMobileViewport } from "./use-shell-mobile";
import { useShellPanel } from "./use-shell-panel";
import type { OrgNameSuggestion } from "@/domain/capture-org";
import {
  decodeLibraryDragIds,
  encodeLibraryDragIds,
  LIBRARY_ITEM_DRAG_MIME,
  resolveLibraryDragIds,
} from "./library-drag";
import { ImageValidationError, clampImageSlideIndex } from "@/domain/image";
import { isPreviewEnrichPaused } from "./preview-enrich-pause";
import { itemPageHref } from "./item-page-navigation";
import { LibraryItemLinkRedirect } from "./library-item-link";
import type { ImageDetailsDraft, LinkDetailsDraft, NoteDetailsDraft, VideoDetailsDraft, DocumentDetailsDraft } from "./item-edit-dialog";
import { useItemTitles } from "./use-item-titles";
import { isolate } from "@/i18n/bidi";

type RestoreFocus = { id: string; action: "edit" | "delete" };

function getEmptyStateMessage(
  t: Translations<"Library">,
  view: LibraryViewState,
  hasActiveSearch: boolean,
  collectionId: string | null,
): string {
  if (hasActiveSearch) return t("emptyMatching");
  if (view.type !== null) return Array.isArray(view.type) ? t("emptyTypes") : t("emptyType");
  if (view.tag !== null) return t("emptyTag");
  if (view.unsorted) return t("emptyUnsorted");
  if (collectionId !== null) return t("emptyCollection");
  if (view.trash) return t("emptyTrash");
  return t("emptyLibrary");
}

/** Resume enrich + flush deferred enrich reloads after folder clicks stop. */
const BROWSE_IDLE_MS = 2500;

function libraryViewTitle(
  t: Translations<"Library">,
  browseCollection: Collection | null,
  browseUnsorted: boolean,
  typeLabel: string | null,
  browseTagName: string | null,
): string {
  if (browseCollection) {
    return browseCollection.name;
  }
  if (browseUnsorted) {
    return t("unsorted");
  }
  if (browseTagName) {
    return browseTagName;
  }
  return typeLabel ?? t("allItems");
}

type LibraryData = { items: Item[]; trashedItems: Item[]; tags: Tag[]; collections: Collection[]; pinnedCollectionIds: string[] };

export function Library() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const itemLink = pathname.startsWith("/items/") ? null : parseLibraryItemLink(searchParams);
  return itemLink ? <LibraryItemLinkRedirect link={itemLink} search={searchParams.toString()} /> : <LibraryView />;
}

function LibraryView() {
  const titles = useItemTitles();
  const t = useTranslations("Library");
  const tView = useTranslations("LibraryView");
  const tBanners = useTranslations("ShellBanners");
  const itemError = useItemErrorMessage();
  const typeLabel = useLibraryTypeLabel();
  const typeAlternatives = useLibraryTypeAlternatives();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlSearchKey = searchParams.toString();
  /** Local view is the source of truth so folder clicks update the sidebar immediately. */
  const [view, setView] = useState(() => parseLibraryViewState(searchParams));
  const viewRef = useRef(view);
  useLayoutEffect(() => { viewRef.current = view; }, [view]);
  /** Ignore stale Next.js URL updates from older router.push while clicking fast. */
  const ignoreUrlSyncRef = useRef(false);
  const lastWrittenSearchRef = useRef(urlSearchKey);
  const urlWriteTimerRef = useRef<number | null>(null);
  const browseIdleTimerRef = useRef<number | null>(null);
  const pendingEnrichPatchIdsRef = useRef<Set<string>>(new Set());
  const flushEnrichPatchesRef = useRef<((ids: string[]) => void) | null>(null);
  const flushSoftReloadRef = useRef<(() => void) | null>(null);
  /** An open editor lives in its card, so a reload that moves or drops the card would lose the draft. */
  const editorOpenRef = useRef(false);
  const heldReloadRef = useRef(false);

  useEffect(() => {
    if (pathname.startsWith("/items/")) return;
    if (urlSearchKey === lastWrittenSearchRef.current) {
      ignoreUrlSyncRef.current = false;
      return;
    }
    if (ignoreUrlSyncRef.current) {
      // Older navigation finished after a newer click — do not stomp local view.
      return;
    }
    setView(parseLibraryViewState(searchParams));
  }, [urlSearchKey, searchParams, pathname]);

  useEffect(() => {
    function onPopState() {
      if (window.location.pathname.startsWith("/items/")) return;
      ignoreUrlSyncRef.current = false;
      const params = new URLSearchParams(window.location.search);
      lastWrittenSearchRef.current = params.toString();
      setView(parseLibraryViewState(params));
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    return () => {
      if (urlWriteTimerRef.current !== null) {
        window.clearTimeout(urlWriteTimerRef.current);
      }
      if (browseIdleTimerRef.current !== null) {
        window.clearTimeout(browseIdleTimerRef.current);
      }
    };
  }, []);

  const scheduleBrowseIdle = useCallback(() => {
    pausePreviewEnrichForNavigation();
    if (browseIdleTimerRef.current !== null) {
      window.clearTimeout(browseIdleTimerRef.current);
    }
    browseIdleTimerRef.current = window.setTimeout(() => {
      browseIdleTimerRef.current = null;
      setViewportPreviewEnrichEnabled(true);
      if (pendingEnrichPatchIdsRef.current.size > 0) {
        const ids = [...pendingEnrichPatchIdsRef.current];
        pendingEnrichPatchIdsRef.current.clear();
        flushEnrichPatchesRef.current?.(ids);
      }
    }, BROWSE_IDLE_MS);
  }, []);

  const [items, setItems] = useState<Item[]>([]);
  const [trashedItems, setTrashedItems] = useState<Item[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [pinnedCollectionIds, setPinnedCollectionIds] = useState<string[]>([]);
  const shownDataRef = useRef<LibraryData>({ items, trashedItems, tags, collections, pinnedCollectionIds });
  useLayoutEffect(() => {
    shownDataRef.current = { items, trashedItems, tags, collections, pinnedCollectionIds };
  }, [items, trashedItems, tags, collections, pinnedCollectionIds]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [trashUndoItems, setTrashUndoItems] = useState<Item[]>([]);
  // A failed undo holds the notice open so the retry stays reachable.
  const [trashUndoPaused, setTrashUndoPaused] = useState(false);
  const singleTrashPending = useRef(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [noteFormatDraft, setNoteFormatDraft] = useState<"plain" | "markdown">("plain");
  const [linkNoteDraft, setLinkNoteDraft] = useState("");
  const [editTitleDraft, setEditTitleDraft] = useState("");
  const [editImageTitleDraft, setEditImageTitleDraft] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [noteBaseDraft, setNoteBaseDraft] = useState<NoteText>({ content: "" });
  const [editConflict, setEditConflict] = useState<NoteItem | null>(null);
  const [editMissingImageId, setEditMissingImageId] = useState<string | null>(null);
  const [tagErrorItemId, setTagErrorItemId] = useState<string | null>(null);
  const [tagError, setTagError] = useState<string | null>(null);
  const [collectionErrorItemId, setCollectionErrorItemId] = useState<
    string | null
  >(null);
  const [collectionError, setCollectionError] = useState<string | null>(null);
  const [collectionManageError, setCollectionManageError] = useState<
    string | null
  >(null);
  const [galleryError, setGalleryError] = useState<string | null>(null);
  const [pendingMutation, setPendingMutation] = useState<PendingMutation | null>(
    null,
  );
  const [pendingCollectionPreferenceId, setPendingCollectionPreferenceId] =
    useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [contextPackRequest, setContextPackRequest] = useState<ContextPackRequest | null>(null);
  const [organizationDelete, setOrganizationDelete] = useState<{
    kind: "collections" | "tags";
    ids: string[];
    hiddenCount: number;
  } | null>(null);
  const [organizationDeleteOpen, setOrganizationDeleteOpen] = useState(false);
  const [organizationDeleteError, setOrganizationDeleteError] = useState<string | null>(null);
  const [collectionDeleteDestination, setCollectionDeleteDestination] = useState<CollectionDeleteDestination>("unsorted");
  const [bulkPanel, setBulkPanel] = useState<BulkPanel>(null);
  const [bulkDeleteTarget, setBulkDeleteTarget] = useState<{ ids: string[]; hiddenCount: number } | null>(null);
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [bulkTagDraft, setBulkTagDraft] = useState("");
  const [bulkCollectionDraft, setBulkCollectionDraft] = useState("");
  const [pendingCollectionDeleteId, setPendingCollectionDeleteId] = useState<string | null>(null);
  const [pendingTagDeleteId, setPendingTagDeleteId] = useState<string | null>(null);
  const [tagManageError, setTagManageError] = useState<string | null>(null);
  const [draggingIds, setDraggingIds] = useState<Set<string>>(() => new Set());
  const [dropTargetCollectionId, setDropTargetCollectionId] = useState<
    string | null
  >(null);
  const [dragError, setDragError] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
  const { panelOpen, panelReady, onPanelOpenChange } = useShellPanel();
  const [previewEnrichProgress, setPreviewEnrichProgress] =
    useState<PreviewEnrichProgress>(null);

  const libraryHeadingRef = useRef<HTMLHeadingElement>(null);
  const mainScrollRef = useRef<HTMLDivElement>(null);
  const libraryGridRef = useRef<LibraryPreviewHandle>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const reviewButtonRef = useRef<HTMLButtonElement>(null);
  const agentReview = useAgentReviewOffer();
  const [documentRevision, setDocumentRevision] = useState("initial");
  const prevBrowseScopeRef = useRef<string | null>(null);
  const pendingNavScopeLabelRef = useRef<string | null>(null);
  const [liveBrowseIndexes, setLiveBrowseIndexes] = useState(() => buildLibraryBrowseIndexes([]));
  const browseIndexesRef = useRef(liveBrowseIndexes);
  const [browseIndexEpoch, setBrowseIndexEpoch] = useState(0);
  const navigationGenerationRef = useRef(0);
  const [navigationGeneration, setNavigationGeneration] = useState(0);
  const firstEditFieldRef = useRef<HTMLTextAreaElement | HTMLInputElement | null>(
    null,
  );
  const restoreFocusRef = useRef<RestoreFocus | null>(null);

  useEffect(() => {
    let cancelled = false;
    let softReloadTimer: number | null = null;
    let requestGeneration = 0;
    let hasLoaded = false;
    /** The last load that reached the screen. */
    let loaded: { revision: string | undefined; data: LibraryData } | null = null;

    async function reload(options?: { soft?: boolean }) {
      const generation = ++requestGeneration;
      const soft = options?.soft === true && hasLoaded;
      if (!soft) {
        setLoadState("loading");
      }

      try {
        const {
          items: nextItems, trashed: nextTrash, tags: nextTags, collections: nextCollections, preferences,
          documentRevision: nextDocumentRevision, revision,
        } = await loadLibrary();
        await loadPreviewLayouts([...nextItems, ...nextTrash]).catch(() => {});
        if (!cancelled && generation === requestGeneration && soft && editorOpenRef.current) {
          heldReloadRef.current = true;
        } else if (!cancelled && generation === requestGeneration) {
          // Cards whose media never loaded would otherwise grow on first decode and shift their column.
          void backfillPreviewLayouts(nextItems, () => cancelled || generation !== requestGeneration).catch(() => {});
          hasLoaded = true;
          const nextIndexes = buildLibraryBrowseIndexes(nextItems);
          browseIndexesRef.current = nextIndexes;
          setLiveBrowseIndexes(nextIndexes);
          setBrowseIndexEpoch((epoch) => epoch + 1);
          setItems(nextItems);
          setTrashedItems(nextTrash);
          setTags(nextTags);
          setDocumentRevision(nextDocumentRevision);
          setCollections(nextCollections);
          const currentView = viewRef.current;
          const available = new Set((currentView.collections ? nextCollections
            : currentView.tags ? nextTags
            : currentView.trash ? nextTrash : nextItems).map((entry) => entry.id));
          setSelectedIds((previous) => {
            const retained = [...previous].filter((id) => available.has(id));
            return retained.length === previous.size ? previous : new Set(retained);
          });
          setPinnedCollectionIds(preferences.pinnedCollectionIds);
          loaded = {
            revision,
            data: { items: nextItems, trashedItems: nextTrash, tags: nextTags, collections: nextCollections, pinnedCollectionIds: preferences.pinnedCollectionIds },
          };
          setLoadState("ready");
        }
      } catch {
        if (!cancelled && generation === requestGeneration) {
          if (!soft) {
            setLoadState("error");
          }
        }
      }
    }

    /** Whether storage still holds exactly what is on screen. Any doubt counts as no. */
    async function isUnchanged(): Promise<boolean> {
      const current = loaded;
      if (current?.revision === undefined) return false;
      const revision = await getLibraryRevision().catch(() => undefined);
      const shown = shownDataRef.current;
      return revision === current.revision && loaded === current
        && (Object.keys(shown) as (keyof LibraryData)[]).every((key) => shown[key] === current.data[key]);
    }

    async function reloadIfChanged() {
      const unchanged = await isUnchanged();
      if (cancelled) return;
      if (unchanged) {
        // Preview sizes live outside the revision, so they are looked after on every return to the tab.
        const generation = requestGeneration;
        const { items: shownItems, trashedItems: shownTrash } = shownDataRef.current;
        await loadPreviewLayouts([...shownItems, ...shownTrash]).catch(() => {});
        void backfillPreviewLayouts(shownItems, () => cancelled || generation !== requestGeneration).catch(() => {});
      } else if (editorOpenRef.current) heldReloadRef.current = true;
      else void reload({ soft: true });
    }

    void reload();
    let reloadAnyway = false;
    function scheduleSoftReload(options?: { onlyIfChanged?: boolean }) {
      if (!options?.onlyIfChanged) reloadAnyway = true;
      if (softReloadTimer !== null) {
        window.clearTimeout(softReloadTimer);
      }
      softReloadTimer = window.setTimeout(() => {
        softReloadTimer = null;
        const onlyIfChanged = !reloadAnyway;
        reloadAnyway = false;
        if (editorOpenRef.current) heldReloadRef.current = true;
        else if (onlyIfChanged) void reloadIfChanged();
        else void reload({ soft: true });
      }, 150);
    }
    flushSoftReloadRef.current = scheduleSoftReload;

    async function patchEnrichItems(ids: string[]) {
      if (ids.length === 0) {
        return;
      }
      try {
        const rows = await Promise.all(ids.map((id) => getItem(id)));
        if (cancelled) {
          return;
        }
        const patches = rows.filter((item): item is Item => item !== null);
        if (patches.length === 0) {
          return;
        }
        setItems((prev) => {
            let next: Item[] | null = null;
            let indexChanged = false;
            for (const item of patches) {
              const index = prev.findIndex((row) => row.id === item.id);
              if (index === -1) {
                continue;
              }
              if (prev[index] === item) {
                continue;
              }
              if (
                replaceItemInBrowseIndexes(
                  browseIndexesRef.current,
                  item.id,
                  item,
                )
              ) {
                indexChanged = true;
              }
              if (!next) {
                next = prev.slice();
              }
              next[index] = item;
            }
            if (indexChanged) {
              setBrowseIndexEpoch((epoch) => epoch + 1);
            }
            return next ?? prev;
          });
      } catch {
        // ignore — user actions still trigger a full reload
      }
    }
    flushEnrichPatchesRef.current = (ids) => {
      void patchEnrichItems(ids);
    };

    function scheduleEnrichItemPatch(itemId: string) {
      if (editorOpenRef.current) {
        heldReloadRef.current = true;
        return;
      }
      if (isPreviewEnrichPaused() || browseIdleTimerRef.current !== null) {
        pendingEnrichPatchIdsRef.current.add(itemId);
        return;
      }
      void patchEnrichItems([itemId]);
    }

    function onItemsChanged(event: Event) {
      if (isEnrichItemsChanged(event)) {
        const itemId = enrichChangedItemId(event);
        if (itemId) {
          scheduleEnrichItemPatch(itemId);
          return;
        }
      }
      scheduleSoftReload();
    }
    function onFocus() {
      scheduleSoftReload({ onlyIfChanged: true });
    }
    function onVisible() {
      if (document.visibilityState === "visible") scheduleSoftReload({ onlyIfChanged: true });
    }
    window.addEventListener(ITEMS_CHANGED_EVENT, onItemsChanged);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      flushSoftReloadRef.current = null;
      flushEnrichPatchesRef.current = null;
      if (softReloadTimer !== null) {
        window.clearTimeout(softReloadTimer);
      }
      window.removeEventListener(ITEMS_CHANGED_EVENT, onItemsChanged);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [loadAttempt]);

  useEffect(() => {
    void wakeLinkPreviewRetries();
    function onOnline() {
      void wakeLinkPreviewRetries();
    }
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("online", onOnline);
    };
  }, []);

  useEffect(() => {
    void resumePreviewWelcomeBatch();
    return subscribePreviewEnrichProgress(setPreviewEnrichProgress);
  }, []);

  useEffect(() => {
    function onPreviewWelcome(event: Event) {
      const detail = (event as CustomEvent<PreviewWelcomeDetail>).detail;
      void startPreviewWelcomeBatch(detail.linkIds);
    }
    window.addEventListener(PREVIEW_WELCOME_EVENT, onPreviewWelcome);
    return () => {
      window.removeEventListener(PREVIEW_WELCOME_EVENT, onPreviewWelcome);
    };
  }, []);

  useLayoutEffect(() => {
    if (editingId) {
      firstEditFieldRef.current?.focus();
      return;
    }

    const restore = restoreFocusRef.current;
    if (!restore) {
      return;
    }

    document.querySelector<HTMLButtonElement>(
      `button[data-item-actions="${restore.id}"]`,
    )?.focus();
    restoreFocusRef.current = null;
  }, [editingId, items]);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
    setOrganizationDeleteOpen(false);
    setOrganizationDeleteError(null);
    setBulkPanel(null);
    setBulkDeleteTarget(null);
    setBulkError(null);
    setBulkTagDraft("");
    setBulkCollectionDraft("");
  }, []);

  function toggleItemSelected(id: string) {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  const sampleItems = useLibrarySampleItems(() => {
    setTrashUndoItems([]);
    setTrashUndoPaused(false);
    bookmarksImport.clearNotice();
  });
  const bookmarksImport = useLibraryBookmarksImport(() => {
    setTrashUndoItems([]);
    setTrashUndoPaused(false);
    sampleItems.clearNotice();
  });
  const hasSampleItems = useMemo(() => items.some((item) => isSampleItemId(item.id)), [items]);
  const trashActions = useLibraryTrashActions(libraryHeadingRef, (ids) => {
    const removed = new Set(ids);
    setSelectedIds((previous) => new Set([...previous].filter((id) => !removed.has(id))));
  });
  const mutationBusy =
    pendingMutation !== null || pendingCollectionPreferenceId !== null || trashActions.busy;
  const previewBusy = pendingCollectionPreferenceId !== null || trashActions.busy || (
    pendingMutation !== null && pendingMutation.op !== "assign-tag" && pendingMutation.op !== "unassign-tag" && pendingMutation.op !== "assign-collection"
  );
  const tagsById = new Map(tags.map((tag) => [tag.id, tag]));
  const collectionsById = useMemo(
    () => new Map(collections.map((collection) => [collection.id, collection])),
    [collections],
  );
  const browseCollectionId = view.collection;
  const browseCollection =
    browseCollectionId !== null
      ? (collectionsById.get(browseCollectionId) ?? null)
      : null;
  useLayoutEffect(() => {
    setCaptureCollectionName(view.trash ? null : browseCollection?.name ?? null);
    return () => setCaptureCollectionName(null);
  }, [browseCollection, view.trash]);
  const browseTagId =
    view.tag !== null && tagsById.has(view.tag) ? view.tag : null;
  const browseTagName =
    browseTagId !== null ? (tagsById.get(browseTagId)?.name ?? null) : null;
  const browseType = view.type;
  const browseUnsorted = view.unsorted;
  const browseLayout = view.layout;
  const searchQuery = view.q;
  const trashIndexes = useMemo(() => buildLibraryBrowseIndexes(trashedItems), [trashedItems]);
  const browseItems = view.trash ? trashedItems : items;
  const documentSearch = useDocumentSearch(browseItems, tags, view.collections || view.tags ? "" : searchQuery, documentRevision);
  const resultQuery = view.collections || view.tags ? searchQuery : documentSearch.query;
  const resultView = useMemo(() => ({ ...view, q: resultQuery }), [view, resultQuery]);
  const browseIndexes = view.trash ? trashIndexes : liveBrowseIndexes;
  const typeFilterActive = browseType !== null;
  const typeCountIndexes = useMemo(
    () => typeFilterActive ? buildLibraryBrowseIndexes(browseItems) : null,
    [browseItems, typeFilterActive],
  );
  const sidebarCounts = useMemo(() => countSidebarItems(items), [items]);
  const recentItems = useCallback((kind: "collection" | "tag", id: string) => {
    const addedAt = (item: Item) => (kind === "collection" ? item.collectionAddedAt ?? item.createdAt : item.createdAt);
    return items
      .filter(item => (kind === "collection" ? item.collectionIds : item.tagIds).includes(id))
      .sort((left, right) => addedAt(right) - addedAt(left))
      .slice(0, 4);
  }, [items]);
  const orderedCollections = useMemo(
    () => orderCollectionsByPins(collections, pinnedCollectionIds),
    [collections, pinnedCollectionIds],
  );
  const collectionFolders = useMemo(
    () => view.collections ? buildOrganizationPreviews(
      orderCollectionsByPins(sortLibraryItems(collections, view.sort), pinnedCollectionIds),
      items,
      "",
      "collections",
    ) : [],
    [collections, items, pinnedCollectionIds, view.collections, view.sort],
  );
  const tagCards = useMemo(
    () => view.tags ? buildOrganizationPreviews(sortLibraryItems(tags, view.sort), items, "", "tags") : [],
    [tags, items, view.tags, view.sort],
  );
  const overviewEntries = view.collections ? collectionFolders : tagCards;
  const visibleOverviewEntries = overviewEntries.filter(entry => entry.organization.name.toLowerCase().includes(normalizeSearchQuery(view.q)));
  const overviewCount = visibleOverviewEntries.length;
  const visibleItems = useMemo(
    () =>
      filterAndSortLibraryItems(
        browseItems,
        tags,
        resultView,
        collectionsById,
        browseIndexes,
        documentSearch.matches,
      ),
    [browseItems, tags, resultView, collectionsById, browseIndexes, browseIndexEpoch, documentSearch.matches],
  );
  const headerItemCount = visibleItems.length;
  // Without a type filter the results already hold every type; with one, the others need a second pass.
  const typeFilterCounts = useMemo(
    () => countSidebarItems(typeCountIndexes === null ? visibleItems : filterAndSortLibraryItems(
      browseItems,
      tags,
      { ...resultView, type: null },
      collectionsById,
      typeCountIndexes,
      documentSearch.matches,
    )),
    [visibleItems, browseItems, tags, resultView, collectionsById, typeCountIndexes, documentSearch.matches],
  );
  const editorOpen = editingId !== null && !view.collections && !view.tags && visibleItems.some((item) => item.id === editingId);
  useLayoutEffect(() => {
    editorOpenRef.current = editorOpen;
    if (editorOpen || !heldReloadRef.current) return;
    heldReloadRef.current = false;
    flushSoftReloadRef.current?.();
  }, [editorOpen]);
  const browseScopeKey = `${Boolean(view.tags)}|${Boolean(view.collections)}|${Boolean(view.trash)}|${browseCollectionId ?? ""}|${browseUnsorted}|${browseType ?? ""}|${browseTagId ?? ""}`;
  const selectionEntries = view.collections || view.tags
    ? visibleOverviewEntries.map(entry => entry.organization)
    : visibleItems;
  const hasActiveSearch = normalizeSearchQuery(searchQuery).length > 0;
  useSearchAnalytics(
    resultQuery,
    view.collections || view.tags ? overviewCount : headerItemCount,
    documentSearch.pending,
    view.trash ? "trash" : view.collections ? "collections" : view.tags ? "tags" : browseCollectionId ? "collection"
      : browseTagId ? "tag" : browseUnsorted ? "unsorted" : browseType ? "type" : "library",
  );
  const emptyStateKind = getEmptyStateKind(view, hasActiveSearch, items.length);
  const entireSearch = entireLibrarySearch(view);
  const scopeTypes = typeAlternatives(browseType);
  const emptySearchScope = [view.trash ? t("trash") : browseCollection?.name ?? (browseUnsorted ? t("unsorted") : t("scopeLibrary")), browseTagName ? t("scopeTag", { name: browseTagName }) : null, scopeTypes ? t("scopeTypes", { types: scopeTypes }) : null].filter(Boolean).join(" · ");
  const emptyStateMessage = getEmptyStateMessage(t, view, hasActiveSearch, browseCollectionId);
  const allVisibleSelected =
    selectionEntries.length > 0 &&
    selectionEntries.every(entry => selectedIds.has(entry.id));
  const visibleSelectionIds = new Set(selectionEntries.map((entry) => entry.id));
  const hiddenSelectedCount = [...selectedIds].filter((id) => !visibleSelectionIds.has(id)).length;

  function selectAllVisible() {
    setSelectedIds(new Set(selectionEntries.map(entry => entry.id)));
  }

  function clearHiddenSelection() {
    setSelectedIds((previous) => new Set([...previous].filter((id) => visibleSelectionIds.has(id))));
  }

  function requestOrganizationDelete(ids: string[]) {
    if (mutationBusy || ids.length === 0) return;
    setCollectionDeleteDestination("unsorted");
    setOrganizationDelete({ kind: view.collections ? "collections" : "tags", ids: [...ids], hiddenCount: ids.filter((id) => !visibleSelectionIds.has(id)).length });
    setOrganizationDeleteError(null);
    setOrganizationDeleteOpen(true);
  }

  async function confirmOrganizationDelete() {
    if (!organizationDelete || mutationBusy) return;
    setPendingMutation({ op: "bulk-delete" });
    setOrganizationDeleteError(null);
    try {
      if (organizationDelete.kind === "collections") {
        await deleteCollections(organizationDelete.ids, collectionDeleteDestination);
      } else {
        await deleteTags(organizationDelete.ids);
      }
      clearSelection();
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
      libraryHeadingRef.current?.focus();
    } catch {
      // Persistence errors carry English or Dexie text, so the dialog shows its own sentence.
      setOrganizationDeleteError(tView("deleteFailed"));
    } finally {
      setPendingMutation(null);
    }
  }

  const organizationDeleteFolders = organizationDelete?.kind === "collections";
  const organizationDeleteCount = organizationDelete?.ids.length ?? 0;

  const selectionActive = selectedIds.size > 0;
  const itemsById = new Map(items.map((item) => [item.id, item]));
  const deleteCollectionTarget = pendingCollectionDeleteId
    ? collections.find((entry) => entry.id === pendingCollectionDeleteId) ?? null
    : null;
  const deleteTagTarget = pendingTagDeleteId
    ? tags.find((entry) => entry.id === pendingTagDeleteId) ?? null
    : null;
  const tagSuggestions: OrgNameSuggestion[] = tags.map((tag) => ({
    id: tag.id,
    name: tag.name,
  }));
  const collectionSuggestions: OrgNameSuggestion[] = collections.map(
    (collection) => ({
      id: collection.id,
      name: collection.name,
    }),
  );
  const selectedOrganizationItems = [...selectedIds]
    .map(id => itemsById.get(id))
    .filter((item): item is Item => Boolean(item));
  const selectionTagCounts = new Map<string, number>();
  for (const item of selectedOrganizationItems) {
    for (const tagId of item.tagIds) {
      selectionTagCounts.set(tagId, (selectionTagCounts.get(tagId) ?? 0) + 1);
    }
  }
  const bulkRemoveTagSuggestions = tags
    .filter(tag => selectionTagCounts.has(tag.id))
    .map(tag => ({ id: tag.id, name: tag.name }));
  const bulkPartialTagNames = bulkRemoveTagSuggestions
    .filter(tag => selectionTagCounts.get(tag.id) !== selectedOrganizationItems.length)
    .map(tag => tag.name);
  const selectedCollectionIds = new Set(selectedOrganizationItems.map(item => item.collectionIds[0] ?? null));
  const bulkCollectionMixed = selectedCollectionIds.size > 1;
  const bulkCollectionId = bulkCollectionMixed ? null : selectedOrganizationItems[0]?.collectionIds[0];
  const bulkCollectionName = bulkCollectionId ? collectionsById.get(bulkCollectionId)?.name ?? null : null;
  const inspectId = view.item;

  const updateView = useCallback(
    (
      patch: Partial<LibraryViewState>,
      history: "replace" | "push" = "replace",
    ) => {
      const current = viewRef.current;
      const next = mergeLibraryViewState(current, patch);
      const scopeChanged =
        next.tags !== current.tags ||
        next.collections !== current.collections ||
        next.trash !== current.trash ||
        next.collection !== current.collection ||
        next.unsorted !== current.unsorted ||
        next.type !== current.type ||
        next.tag !== current.tag;
      if (scopeChanged) {
        scheduleBrowseIdle();
        navigationGenerationRef.current += 1;
        setNavigationGeneration(navigationGenerationRef.current);
        const scopeLabel = `${next.collection ?? "all"}|${next.unsorted}|${next.type ?? ""}|${next.tag ?? ""}`;
        pendingNavScopeLabelRef.current = scopeLabel;
        markLibraryNavScopeChange(scopeLabel);
      }
      setView(next);
      viewRef.current = next;

      const href = libraryViewHref(pathname, next);
      const search = href.includes("?") ? href.slice(href.indexOf("?") + 1) : "";
      lastWrittenSearchRef.current = search;
      ignoreUrlSyncRef.current = true;

      if (process.env.NODE_ENV === "test") {
        if (history === "push") {
          router.push(href, { scroll: false });
        } else {
          router.replace(href, { scroll: false });
        }
        return;
      }

      if (urlWriteTimerRef.current !== null) {
        window.clearTimeout(urlWriteTimerRef.current);
      }
      urlWriteTimerRef.current = window.setTimeout(() => {
        urlWriteTimerRef.current = null;
        if (history === "push") {
          window.history.pushState(window.history.state, "", href);
        } else {
          window.history.replaceState(window.history.state, "", href);
        }
      }, 100);
    },
    [pathname, router, scheduleBrowseIdle],
  );

  const clearFilters = useCallback(() => {
    document.getElementById("library-search")?.focus();
    updateView({ q: "", type: null, tag: null, item: null, slide: 0 }, "push");
  }, [updateView]);

  const searchEntireLibrary = entireSearch ? () => {
    document.getElementById("library-search")?.focus();
    updateView(entireSearch, "push");
  } : undefined;

  useLayoutEffect(() => {
    if (pendingNavScopeLabelRef.current !== null) {
      measureLibraryNavScopeCommit(pendingNavScopeLabelRef.current);
      pendingNavScopeLabelRef.current = null;
    }
    if (prevBrowseScopeRef.current === browseScopeKey) {
      return;
    }
    if (prevBrowseScopeRef.current !== null) {
      clearSelection();
      const main = mainScrollRef.current;
      if (main) {
        main.scrollTop = 0;
      }
    }
    prevBrowseScopeRef.current = browseScopeKey;
  }, [browseScopeKey, clearSelection]);

  const inspectedItem =
    inspectId === null || view.trash
      ? null
      : (items.find((entry) => entry.id === inspectId) ?? null);

  useEffect(() => {
    if (
      browseCollectionId !== null &&
      loadState === "ready" &&
      browseCollection === null
    ) {
      let canceled = false;
      const collectionId = browseCollectionId;
      void listCollections().then((latestCollections) => {
        if (canceled) return;
        if (latestCollections.some((collection) => collection.id === collectionId)) {
          setCollections(latestCollections);
        } else {
          updateView({ collection: null }, "replace");
        }
      }).catch(() => {
        // Keep the selection if storage is temporarily unavailable.
      });
      return () => { canceled = true; };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clear stale collection once after load
  }, [browseCollectionId, browseCollection, loadState]);

  useEffect(() => {
    if (view.tag !== null && loadState === "ready" && !tagsById.has(view.tag)) {
      updateView({ tag: null }, "replace");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clear stale tag once after load
  }, [view.tag, tagsById, loadState]);

  useEffect(() => {
    if (inspectId !== null && loadState === "ready" && inspectedItem === null) {
      updateView({ item: null, slide: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clear stale item once after load
  }, [inspectId, inspectedItem, loadState]);

  useEffect(() => {
    if (loadState !== "ready") {
      return;
    }
    if (!inspectedItem || inspectedItem.type !== "image") {
      return;
    }
    const clamped = clampImageSlideIndex(inspectedItem.assetIds, view.slide);
    if (clamped !== view.slide) {
      updateView({ slide: clamped });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clamp when assets or slide drift
  }, [inspectedItem, view.slide, loadState]);

  useEffect(() => {
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented || trashActions.confirming || pendingMutation) {
        return;
      }
      if (inspectId !== null) {
        return;
      }
      if (bulkPanel) {
        return;
      }
      if (panelOpen && isShellMobileViewport()) {
        return;
      }
      if (selectedIds.size > 0) {
        clearSelection();
        return;
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [bulkPanel, clearSelection, inspectId, panelOpen, pendingMutation, selectedIds.size, trashActions.confirming]);

  function clearEdit(options?: { restoreFocus?: boolean }) {
    if (options?.restoreFocus && editingId) {
      restoreFocusRef.current = { id: editingId, action: "edit" };
    }
    setEditingId(null);
    setEditDraft("");
    setNoteFormatDraft("plain");
    setEditTitleDraft("");
    setEditImageTitleDraft("");
    clearEditErrors();
  }

  function clearEditErrors() {
    setEditError(null);
    setEditConflict(null);
    setEditMissingImageId(null);
  }

  function closeInspect() {
    updateView({ item: null, slide: 0 }, "push");
    clearEdit();
    setGalleryError(null);
  }

  function openInspect(item: Item, animate = false, fromPreview = false) {
    prepareItemNavigation({ item, tags, collections, animate, fromPreview });
    const returnView = mergeLibraryViewState(viewRef.current, {
      item: null,
      slide: 0,
    });
    router.push(itemPageHref(item.id, libraryViewHref(pathname, returnView)));
  }

  function setInspectSlide(slide: number) {
    updateView({ slide });
  }

  function onEditSaveShortcut(
    event: KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>,
    save: () => void,
  ) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      if (!mutationBusy) {
        save();
      }
    }
  }

  async function moveItemToTrash(id: string) {
    if (mutationBusy || singleTrashPending.current) return;
    const item = itemsById.get(id);
    if (!item) return;
    singleTrashPending.current = true;
    const focusedBefore = document.activeElement;
    const actionMenu = focusedBefore instanceof HTMLElement ? focusedBefore.closest('[role="menu"], .row-action-popup') : null;
    const itemActions = Array.from(document.querySelectorAll<HTMLButtonElement>("button[data-item-actions]")).find(button => button.dataset.itemActions === id);
    const startedNavigation = navigationGenerationRef.current;
    setPendingMutation({ op: "delete", id });
    setDeleteError(null);

    try {
      await deleteItem(id);
      restoreFocusRef.current = null;
      if (startedNavigation === navigationGenerationRef.current && viewRef.current.item === id) {
        updateView({ item: null, slide: 0 });
      }
      setTrashUndoItems(previous => [...previous.filter(entry => entry.id !== id), item].slice(-5));
      setPinError(null);
      sampleItems.clearNotice();
      bookmarksImport.clearNotice();
      setTrashUndoPaused(false);
      setItems(previous => previous.filter(entry => entry.id !== id));
      if (startedNavigation === navigationGenerationRef.current && (document.activeElement === focusedBefore || document.activeElement === itemActions || actionMenu?.contains(document.activeElement) || document.activeElement === document.body)) libraryHeadingRef.current?.focus();
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch {
      setDeleteError(tView("moveToTrashFailed"));
    } finally {
      singleTrashPending.current = false;
      setPendingMutation(null);
    }
  }

  async function undoTrash() {
    if (mutationBusy || singleTrashPending.current) return;
    const ids = trashUndoItems.map(item => item.id);
    if (!ids.length) return;
    singleTrashPending.current = true;
    const focusedBefore = document.activeElement;
    setPendingMutation({ op: "delete", id: ids[0] });
    setDeleteError(null);
    try {
      const restored = await restoreItems(ids);
      const restoredIds = new Set(restored);
      if (document.activeElement === focusedBefore) libraryHeadingRef.current?.focus();
      setTrashUndoPaused(false);
      setTrashUndoItems(previous => previous.filter(item => !restoredIds.has(item.id)));
      const missing = ids.filter(id => !restoredIds.has(id));
      if (missing.length === ids.length) setDeleteError(tView("noLongerInTrash"));
      else if (missing.length > 0) setDeleteError(tView("someNoLongerInTrash", { count: missing.length }));
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch {
      setTrashUndoPaused(true);
      setDeleteError(tView("restoreFailed"));
    } finally {
      singleTrashPending.current = false;
      setPendingMutation(null);
    }
  }

  async function saveNoteEdit(id: string, draft: NoteDetailsDraft) {
    if (pendingMutation) {
      return;
    }

    setPendingMutation({ op: "save-note", id });
    clearEditErrors();

    try {
      await saveNoteWithImages(id, { content: draft.content, format: draft.format }, draft.images ?? [], draft.base);
      clearEdit();
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch (caught) {
      if (caught instanceof NoteConflictError) {
        setEditConflict(caught.stored);
      } else if (caught instanceof NoteImageMissingError) {
        setEditMissingImageId(caught.assetId);
      } else if (caught instanceof NoteValidationError) {
        setEditError(caught.message);
      } else {
        setEditError(tView("saveNoteFailed"));
      }
    } finally {
      setPendingMutation(null);
    }
  }

  async function saveLinkEdit(id: string, draft?: LinkDetailsDraft) {
    if (pendingMutation) {
      return;
    }

    setPendingMutation({ op: "save-link", id });
    setEditError(null);

    try {
      const previous = items.find((item) => item.id === id);
      const previousUrl =
        previous?.type === "link" ? previous.url : undefined;
      const updated = await updateLink(id, draft ?? {
        url: editDraft,
        title: editTitleDraft,
        noteContent: linkNoteDraft,
        noteFormat: noteFormatDraft,
      });
      clearEdit();
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
      if (updated.type === "link" && previousUrl !== undefined && previousUrl !== updated.url) {
        void enrichLinkPreview(updated.id, updated.url);
      }
    } catch (caught) {
      if (caught instanceof LinkValidationError) {
        setEditError(caught.message);
      } else {
        setEditError(tView("saveLinkFailed"));
      }
    } finally {
      setPendingMutation(null);
    }
  }

  async function saveImageEdit(id: string, draft?: ImageDetailsDraft) {
    if (pendingMutation) {
      return;
    }

    setPendingMutation({ op: "save-image", id });
    setEditError(null);

    try {
      await updateImage(
        id,
        draft ?? {
          title: editImageTitleDraft,
          caption: editDraft,
          sourceUrl: editTitleDraft,
        },
      );
      clearEdit();
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch (caught) {
      if (caught instanceof ImageValidationError) {
        setEditError(itemError(caught));
      } else {
        setEditError(tView("saveImageFailed"));
      }
    } finally {
      setPendingMutation(null);
    }
  }

  async function saveVideoEdit(id: string, draft: VideoDetailsDraft) {
    if (pendingMutation) return;
    setPendingMutation({ op: "save-video", id });
    setEditError(null);
    try {
      await updateVideoDetails(id, draft);
      clearEdit();
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch {
      setEditError(tView("saveVideoFailed"));
    } finally {
      setPendingMutation(null);
    }
  }

  async function saveDocumentEdit(id: string, draft: DocumentDetailsDraft) {
    if (pendingMutation) return;
    setPendingMutation({ op: "save-document", id });
    setEditError(null);
    try {
      await updateDocument(id, draft);
      clearEdit();
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch (caught) { setEditError(caught instanceof DocumentValidationError ? itemError(caught) : tView("saveDocumentFailed")); }
    finally { setPendingMutation(null); }
  }

  async function addImagesToItem(itemId: string, files: File[]) {
    if (pendingMutation || files.length === 0) {
      return;
    }

    setPendingMutation({ op: "append-image", id: itemId });
    setGalleryError(null);

    try {
      const uploads = [];
      for (const file of files) {
        assertLocalImageFile(file);
        const bytes = new Uint8Array(await file.arrayBuffer());
        uploads.push({
          bytes,
          mimeType: file.type || "application/octet-stream",
        });
      }
      const updated = await appendImageAssetsToItem(itemId, uploads);
      setItems((previous) =>
        previous.map((entry) => (entry.id === itemId ? updated : entry)),
      );
      updateView({ item: itemId, slide: updated.assetIds.length - 1 });
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch (caught) {
      if (caught instanceof ImageValidationError) {
        setGalleryError(tView("addImagesInvalid", { reason: itemError(caught) }));
      } else {
        setGalleryError(tView("addImagesFailed"));
      }
    } finally {
      setPendingMutation(null);
    }
  }

  async function replaceInspectSlide(itemId: string, file: File) {
    if (pendingMutation || inspectedItem?.type !== "image") {
      return;
    }

    const slideIndex = clampImageSlideIndex(inspectedItem.assetIds, view.slide);
    setPendingMutation({ op: "replace-image-slide", id: itemId });
    setGalleryError(null);

    try {
      assertLocalImageFile(file);
      const bytes = new Uint8Array(await file.arrayBuffer());
      await replaceImageAssetAtIndex(itemId, slideIndex, {
        bytes,
        mimeType: file.type || "application/octet-stream",
      });
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch (caught) {
      if (caught instanceof ImageValidationError) {
        setGalleryError(itemError(caught));
      } else {
        setGalleryError(tView("replaceImageFailed"));
      }
    } finally {
      setPendingMutation(null);
    }
  }

  async function addTagToItem(itemId: string, name: string) {
    if (pendingMutation) {
      return;
    }

    setPendingMutation({ op: "assign-tag", id: itemId });
    setTagErrorItemId(null);
    setTagError(null);

    try {
      const tag = await createTag({ name });
      await assignTagToItem(itemId, tag.id);
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch (caught) {
      setTagErrorItemId(itemId);
      if (caught instanceof TagValidationError) {
        setTagError(itemError(caught));
      } else {
        setTagError(tView("addTagFailed"));
      }
    } finally {
      setPendingMutation(null);
    }
  }

  async function removeTagFromItem(itemId: string, tagId: string) {
    if (pendingMutation) {
      return;
    }

    setPendingMutation({ op: "unassign-tag", id: itemId });
    setTagErrorItemId(null);
    setTagError(null);

    try {
      await unassignTagFromItem(itemId, tagId);
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch {
      setTagErrorItemId(itemId);
      setTagError(tView("removeTagFailed"));
    } finally {
      setPendingMutation(null);
    }
  }

  async function addCollectionToItem(itemId: string, name: string) {
    if (pendingMutation) {
      return;
    }

    setPendingMutation({ op: "assign-collection", id: itemId });
    setCollectionErrorItemId(null);
    setCollectionError(null);

    try {
      const collection = await createCollection({ name });
      await assignCollectionToItem(itemId, collection.id);
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch (caught) {
      setCollectionErrorItemId(itemId);
      if (caught instanceof CollectionValidationError) {
        setCollectionError(itemError(caught));
      } else {
        setCollectionError(tView("addToCollectionFailed"));
      }
    } finally {
      setPendingMutation(null);
    }
  }

  async function clearItemCollection(itemId: string) {
    if (pendingMutation) return;
    setPendingMutation({ op: "assign-collection", id: itemId });
    setCollectionErrorItemId(null);
    setCollectionError(null);
    try {
      await clearCollectionOnItem(itemId);
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch {
      setCollectionErrorItemId(itemId);
      setCollectionError(tView("moveToUnsortedFailed"));
    } finally {
      setPendingMutation(null);
    }
  }

  async function bulkDeleteSelected() {
    const ids = bulkDeleteTarget?.ids ?? [];
    if (ids.length === 0 || pendingMutation) {
      return;
    }

    setPendingMutation({ op: "bulk-delete" });
    setBulkError(null);

    try {
      for (const id of ids) {
        await deleteItem(id);
      }
      if (ids.some((id) => view.item === id)) {
        updateView({ item: null, slide: 0 });
      }
      clearSelection();
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch {
      setBulkError(tView("bulkTrashFailed"));
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } finally {
      setPendingMutation(null);
    }
  }

  async function bulkAddTag(name: string) {
    const ids = [...selectedIds];
    if (ids.length === 0 || pendingMutation) {
      return;
    }

    setPendingMutation({ op: "bulk-assign-tag" });
    setBulkError(null);

    try {
      const tag = await createTag({ name });
      for (const itemId of ids) {
        await assignTagToItem(itemId, tag.id);
      }
      setBulkTagDraft("");
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch (caught) {
      if (caught instanceof TagValidationError) {
        setBulkError(itemError(caught));
      } else {
        setBulkError(tView("bulkAddTagFailed"));
      }
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } finally {
      setPendingMutation(null);
    }
  }

  async function bulkRemoveTag(name: string) {
    const ids = [...selectedIds];
    if (ids.length === 0 || pendingMutation) {
      return;
    }

    const normalized = normalizeTagName(name);
    const tag = tags.find((entry) => entry.name === normalized);
    if (!tag) {
      setBulkError(tView("bulkTagNotFound"));
      return;
    }

    setPendingMutation({ op: "bulk-unassign-tag" });
    setBulkError(null);

    try {
      for (const itemId of ids) {
        await unassignTagFromItem(itemId, tag.id);
      }
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch {
      setBulkError(tView("bulkRemoveTagFailed"));
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } finally {
      setPendingMutation(null);
    }
  }

  async function bulkRemoveAllTags() {
    const selected = [...selectedIds]
      .map((id) => itemsById.get(id))
      .filter((item): item is Item => Boolean(item));
    if (selected.length === 0 || pendingMutation) {
      return;
    }

    setPendingMutation({ op: "bulk-unassign-tag" });
    setBulkError(null);

    try {
      for (const item of selected) {
        for (const tagId of item.tagIds) {
          await unassignTagFromItem(item.id, tagId);
        }
      }
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch {
      setBulkError(tView("bulkRemoveAllTagsFailed"));
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } finally {
      setPendingMutation(null);
    }
  }

  async function bulkClearCollection() {
    const ids = [...selectedIds];
    if (ids.length === 0 || pendingMutation) return;
    setPendingMutation({ op: "bulk-clear-collection" });
    setBulkError(null);
    try {
      await clearCollectionsOnItems(ids);
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch {
      setBulkError(tView("bulkUnsortedFailed"));
    } finally {
      setPendingMutation(null);
    }
  }

  async function bulkAddCollection(name: string) {
    const ids = [...selectedIds];
    if (ids.length === 0 || pendingMutation) {
      return;
    }

    setPendingMutation({ op: "bulk-assign-collection" });
    setBulkError(null);

    try {
      const collection = await createCollection({ name });
      for (const itemId of ids) {
        await assignCollectionToItem(itemId, collection.id);
      }
      setBulkCollectionDraft("");
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch (caught) {
      if (caught instanceof CollectionValidationError) {
        setBulkError(itemError(caught));
      } else {
        setBulkError(tView("bulkCollectionFailed"));
      }
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } finally {
      setPendingMutation(null);
    }
  }

  async function assignItemsToCollectionIds(
    itemIds: string[],
    collectionId: string,
    options?: { clearSelection?: boolean },
  ) {
    if (pendingMutation) {
      return;
    }

    const toAssign = [...new Set(itemIds)].filter((id) => {
      const item = itemsById.get(id);
      return item && !item.collectionIds.includes(collectionId);
    });
    if (toAssign.length === 0) {
      setDraggingIds(new Set());
      setDropTargetCollectionId(null);
      return;
    }

    setPendingMutation({ op: "bulk-assign-collection" });
    setDragError(null);

    try {
      for (const itemId of toAssign) {
        await assignCollectionToItem(itemId, collectionId);
      }
      if (options?.clearSelection) {
        clearSelection();
      }
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch {
      setDragError(tView("dragFailed"));
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } finally {
      setPendingMutation(null);
      setDraggingIds(new Set());
      setDropTargetCollectionId(null);
    }
  }

  function handleItemDragStart(itemId: string, event: DragEvent<HTMLElement>) {
    if (mutationBusy) {
      event.preventDefault();
      return;
    }

    const ids = resolveLibraryDragIds(itemId, selectedIds);
    event.dataTransfer.setData(
      LIBRARY_ITEM_DRAG_MIME,
      encodeLibraryDragIds(ids),
    );
    event.dataTransfer.effectAllowed = "move";
    setDraggingIds(new Set(ids));
    setDragError(null);
  }

  function handleItemDragEnd() {
    setDraggingIds(new Set());
    setDropTargetCollectionId(null);
  }

  function handleCollectionDragOver(
    collectionId: string,
    event: DragEvent<HTMLElement>,
  ) {
    if (mutationBusy) {
      return;
    }
    if (!event.dataTransfer.types.includes(LIBRARY_ITEM_DRAG_MIME)) {
      return;
    }
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setDropTargetCollectionId(collectionId);
  }

  function handleCollectionDrop(
    collectionId: string,
    event: DragEvent<HTMLElement>,
  ) {
    event.preventDefault();
    setDropTargetCollectionId(null);
    const ids = decodeLibraryDragIds(
      event.dataTransfer.getData(LIBRARY_ITEM_DRAG_MIME),
    );
    if (!ids) {
      return;
    }
    void assignItemsToCollectionIds(ids, collectionId, {
      clearSelection: true,
    });
  }

  async function togglePinItem(itemId: string) {
    if (!browseCollection || pendingMutation) {
      return;
    }

    const pinned = isItemPinnedInCollection(browseCollection, itemId);
    setPendingMutation({
      op: pinned ? "unpin-item" : "pin-item",
      collectionId: browseCollection.id,
      itemId,
    });
    setPinError(null);

    try {
      if (pinned) {
        await unpinItemInCollection(browseCollection.id, itemId);
      } else {
        await pinItemInCollection(browseCollection.id, itemId);
      }
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch {
      setPinError(tView("pinFailed"));
    } finally {
      setPendingMutation(null);
    }
  }

  function itemPinVisible(item: Item): boolean {
    return (
      browseCollectionId !== null &&
      itemInCollection(item, browseCollectionId)
    );
  }

  function itemIsPinned(item: Item): boolean {
    return browseCollection
      ? isItemPinnedInCollection(browseCollection, item.id)
      : false;
  }

  async function renameCollectionById(id: string, name: string) {
    if (pendingMutation) {
      return;
    }
    const trimmed = name.trim();
    if (!trimmed) {
      return;
    }

    setPendingMutation({
      op: "rename-collection",
      id,
    });
    setCollectionManageError(null);

    try {
      await renameCollection(id, trimmed);
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch (caught) {
      if (caught instanceof CollectionValidationError) {
        setCollectionManageError(itemError(caught));
      } else {
        setCollectionManageError(tView("renameCollectionFailed"));
      }
    } finally {
      setPendingMutation(null);
    }
  }

  async function deleteCollectionById(id: string) {
    const collection = collections.find((entry) => entry.id === id);
    if (!collection || pendingMutation) {
      return;
    }

    setPendingMutation({
      op: "delete-collection",
      id,
    });
    setCollectionManageError(null);

    try {
      await deleteCollection(id, collectionDeleteDestination);
      if (browseCollectionId === id) {
        updateView({ collection: null }, "push");
      }
      setPendingCollectionDeleteId(null);
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch {
      setCollectionManageError(tView("deleteCollectionFailed"));
    } finally {
      setPendingMutation(null);
    }
  }

  async function togglePinnedCollection(id: string) {
    if (mutationBusy) {
      return;
    }
    const pinned = pinnedCollectionIds.includes(id);
    setPendingCollectionPreferenceId(id);
    setCollectionManageError(null);

    try {
      const preferences = pinned
        ? await unpinCollection(id)
        : await pinCollection(id);
      setPinnedCollectionIds(preferences.pinnedCollectionIds);
    } catch {
      setCollectionManageError(tView("collectionPinFailed"));
    } finally {
      setPendingCollectionPreferenceId(null);
    }
  }

  async function reorderPinnedCollection(sourceId: string, targetId: string) {
    if (mutationBusy || sourceId === targetId) {
      return;
    }
    setPendingCollectionPreferenceId(sourceId);
    setCollectionManageError(null);

    try {
      const preferences = await movePinnedCollectionBefore(sourceId, targetId);
      setPinnedCollectionIds(preferences.pinnedCollectionIds);
    } catch {
      setCollectionManageError(tView("reorderPinnedFailed"));
    } finally {
      setPendingCollectionPreferenceId(null);
    }
  }

  async function deleteTagById(id: string) {
    const tag = tags.find((entry) => entry.id === id);
    if (!tag || pendingMutation) {
      return;
    }

    setPendingMutation({ op: "delete-tag", id });
    setTagManageError(null);

    try {
      await deleteTag(id);
      if (browseTagId === id) {
        updateView({ tag: null }, "push");
      }
      setPendingTagDeleteId(null);
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch {
      setTagManageError(tView("deleteTagFailed"));
    } finally {
      setPendingMutation(null);
    }
  }

  const viewTitle = view.collections ? t("collections") : view.tags ? t("tags") : view.trash ? t("trash") : libraryViewTitle(
    t,
    browseCollection,
    browseUnsorted,
    typeLabel(browseType),
    browseTagName,
  );
  // The unfiltered library keeps the bare product name its route metadata gives the tab.
  useDocumentTitle(view.collections || view.tags || view.trash || browseCollection || browseUnsorted || browseTagName || browseType ? [viewTitle] : null);

  function renderLibraryItem(item: Item, placement?: MasonryPlacement) {
    return (
      <LibraryItem
        key={item.id}
        placement={placement}
        item={item}
        trashActions={view.trash ? { onRestore: () => trashActions.restore(item), onDelete: () => trashActions.requestDelete(item) } : undefined}
        searchQuery={resultQuery}
        searchExcerpt={documentSearch.matches?.get(item.id)?.excerpt}
        inspected={!view.trash && inspectId === item.id}
        layoutMode={browseLayout}
        openHref={
          item.type === "image" || item.type === "note" || item.type === "link" || item.type === "video" || item.type === "document"
            ? itemPageHref(
                item.id,
                libraryViewHref(
                  pathname,
                  mergeLibraryViewState(view, { item: null, slide: 0 }),
                ),
              )
            : undefined
        }
        onPrepareOpen={animate => prepareItemNavigation({ item, tags, collections, animate })}
        onOpenInspect={() => openInspect(item)}
        onPreview={!view.trash ? animate => libraryGridRef.current?.openPreview(item.id, animate) : undefined}
        tagNames={resolveItemTags(item, tagsById)}
        tagError={tagErrorItemId === item.id ? tagError : null}
        collections={
          browseCollectionId
            ? []
            : resolveItemCollections(item, collectionsById)
        }
        collectionError={
          collectionErrorItemId === item.id ? collectionError : null
        }
        onBrowseCollection={(collectionId) =>
          updateView({ collection: collectionId }, "push")
        }
        onBrowseTag={(tagId) => updateView({ tag: tagId }, "push")}
        onRemoveTag={(tagId: string) => void removeTagFromItem(item.id, tagId)}
        editing={editingId === item.id && inspectId !== item.id}
        pendingDelete={false}
        mutationBusy={mutationBusy}
        pendingMutation={pendingMutation}
        editError={editError}
        editConflict={editConflict}
        editMissingImageId={editMissingImageId}
        onSaveNote={(draft) => void saveNoteEdit(item.id, draft)}
        onSaveLink={(draft) => void saveLinkEdit(item.id, draft)}
        onSaveImage={(draft) => void saveImageEdit(item.id, draft)}
        onSaveVideo={(draft) => void saveVideoEdit(item.id, draft)}
        onSaveDocument={(draft) => void saveDocumentEdit(item.id, draft)}
        onCancelEdit={() => clearEdit({ restoreFocus: true })}
        onAddTag={(name: string) => void addTagToItem(item.id, name)}
        onAddCollection={(name: string) =>
          void addCollectionToItem(item.id, name)
        }
        onStartEdit={() => {
          setDeleteError(null);
          clearEditErrors();
          setTagError(null);
          setTagErrorItemId(null);
          setCollectionError(null);
          setCollectionErrorItemId(null);
          setEditingId(item.id);
          if (item.type === "note") {
            setEditDraft(item.content);
            setNoteFormatDraft(item.format === "markdown" ? "markdown" : "plain");
            setEditTitleDraft("");
          } else if (item.type === "image") {
            setEditDraft(item.caption);
            setEditImageTitleDraft(item.title);
            setEditTitleDraft(item.sourceUrl);
          } else if (item.type === "link") {
            setEditDraft(item.url);
            setEditTitleDraft(item.title);
            setLinkNoteDraft(item.noteContent ?? "");
            setNoteFormatDraft(item.noteFormat === "markdown" ? "markdown" : "plain");
          }
        }}
        onStartDelete={() => {
          clearEdit();
          setDeleteError(null);
          setTagError(null);
          setTagErrorItemId(null);
          setCollectionError(null);
          setCollectionErrorItemId(null);
          void moveItemToTrash(item.id);
        }}
        selected={selectedIds.has(item.id)}
        selectionActive={selectionActive}
        onToggleSelect={() => toggleItemSelected(item.id)}
        tagSuggestions={tagSuggestions}
        collectionSuggestions={collectionSuggestions}
        dragEnabled={
          !view.trash && !mutationBusy &&
          editingId !== item.id &&
          inspectId !== item.id
        }
        isDragging={draggingIds.has(item.id)}
        onItemDragStart={(event) => handleItemDragStart(item.id, event)}
        onItemDragEnd={handleItemDragEnd}
        pinVisible={itemPinVisible(item)}
        pinned={itemIsPinned(item)}
        onTogglePin={() => void togglePinItem(item.id)}
        onClearCollection={() => void clearItemCollection(item.id)}
      />
    );
  }

  const trashUndoLatest = trashUndoItems.at(-1) ?? null;
  const trashUndoCount = trashUndoItems.length;
  const trashUndoLabel = trashUndoLatest ? titles.actionLabel(trashUndoLatest) : "";

  const topBar = (
      <LibraryTopBar
        headingRef={libraryHeadingRef}
        title={viewTitle}
        itemCount={view.collections || view.tags ? overviewCount : headerItemCount}
        searchQuery={searchQuery}
        searchPending={documentSearch.pending}
        onSearchChange={(value) => updateView({ q: value })}
        searchPlaceholder={view.trash ? t("searchTrash") : browseCollection ? t("searchIn", { name: browseCollection.name }) : browseUnsorted ? t("searchUnsorted") : t("searchLibrary")}
        sort={view.sort}
        onSortChange={(sort) => updateView({ sort }, "push")}
        layout={browseLayout}
        onLayoutChange={(layout) => {
          if (layout !== browseLayout) transitionLibraryLayout(() => updateView({ layout }, "replace"));
        }}
        listColumns={view.listColumns ?? "auto"}
        onListColumnsChange={(listColumns) => updateView({ listColumns }, "replace")}
        onPreview={() => libraryGridRef.current?.openPreview()}
        previewDisabled={previewBusy || loadState !== "ready" || visibleItems.length === 0}
        onExport={() => setContextPackRequest({
          itemIds: visibleItems.map((item) => item.id),
          defaultName: viewTitle,
          source: contextPackSourceForView(view, { collection: browseCollection?.name, tag: browseTagName }),
          pinnedItemIds: browseCollection?.pinnedItemIds,
        })}
        collectionsView={Boolean(view.collections)}
        tagsView={Boolean(view.tags)}
        typeFilter={browseType}
        typeCounts={typeFilterCounts}
        trash={Boolean(view.trash)}
        trashEmptyDisabled={mutationBusy || loadState !== "ready" || trashedItems.length === 0}
        onEmptyTrash={() => trashActions.requestEmpty(trashedItems)}
        onTypeFilterChange={(type) => updateView({ type }, "push")}
        tagFilterName={browseTagName}
        typeFilterName={typeLabel(browseType)}
        onClearSearchFilter={() => updateView({ q: "" }, "push")}
        onClearTypeFilter={() => updateView({ type: null }, "push")}
        onClearTagFilter={() => updateView({ tag: null }, "push")}
        onClearFilters={clearFilters}
        panelOpen={panelOpen}
        onPanelOpenChange={onPanelOpenChange}
        libraryLoading={loadState === "loading"}
        onRemoveSamples={hasSampleItems && !view.trash && !view.collections && !view.tags ? sampleItems.remove : undefined}
        removeSamplesBusy={sampleItems.busy || mutationBusy}
        notice={startNotice(sampleItems.notice, bookmarksImport) ?? (trashUndoLatest ? <UndoNotice
          key={`${trashUndoLatest.id}:${trashUndoCount}`}
          message={t("movedToTrash", { count: trashUndoCount, label: isolate(trashUndoLabel) })}
          undoLabel={t("undoMoveToTrash", { count: trashUndoCount, label: trashUndoLabel })}
          busy={mutationBusy}
          paused={trashUndoPaused}
          onUndo={() => void undoTrash()}
          onDismiss={() => {
            setTrashUndoItems([]);
            setTrashUndoPaused(false);
          }}
        /> : pinError ? <UndoNotice key="pin-error" message={pinError} dismissLabel={tBanners("dismiss")} busy={false} onDismiss={() => setPinError(null)} /> : undefined)}
        selection={view.collections || view.tags ? {
          count: selectedIds.size,
          hiddenCount: hiddenSelectedCount,
          allVisibleSelected,
          busy: mutationBusy,
          onClearSelection: clearSelection,
          onClearHidden: clearHiddenSelection,
          onSelectAllVisible: selectAllVisible,
          onDelete: () => requestOrganizationDelete([...selectedIds]),
          deleteLabel: view.collections ? tView("deleteFolders") : tView("deleteTags"),
        } : undefined}
        bulk={{
          onExport: view.trash ? undefined : () => {
            // Visible order first; selections hidden by search or filters follow in library order.
            const visibleIds = visibleItems.map((item) => item.id).filter((id) => selectedIds.has(id));
            const hiddenIds = items.map((item) => item.id).filter((id) => selectedIds.has(id) && !visibleIds.includes(id));
            setContextPackRequest({
              itemIds: [...visibleIds, ...hiddenIds],
              defaultName: viewTitle,
              source: contextPackSourceForSelection(selectedIds.size, viewTitle),
            });
          },
          allVisibleSelected,
          busy: mutationBusy,
          collectionDraft: bulkCollectionDraft,
          collectionName: bulkCollectionName,
          collectionMixed: bulkCollectionMixed,
          partialTagNames: bulkPartialTagNames,
          collectionSuggestions,
          count: selectedIds.size,
          hiddenCount: hiddenSelectedCount,
          panelCount: bulkPanel === "delete" ? bulkDeleteTarget?.ids.length : undefined,
          panelHiddenCount: bulkPanel === "delete" ? bulkDeleteTarget?.hiddenCount : undefined,
          error: bulkError,
          panel: bulkPanel,
          pendingAddCollection:
            pendingMutation?.op === "bulk-assign-collection",
          pendingClearCollection: pendingMutation?.op === "bulk-clear-collection",
          pendingAddTag: pendingMutation?.op === "bulk-assign-tag",
          pendingDelete: pendingMutation?.op === "bulk-delete",
          pendingRemoveTag: pendingMutation?.op === "bulk-unassign-tag",
          removeTagSuggestions: bulkRemoveTagSuggestions,
          tagDraft: bulkTagDraft,
          tagSuggestions,
          visibleCount: headerItemCount,
          onBulkClearCollection: () => void bulkClearCollection(),
          onBulkAddCollection: (name) => void bulkAddCollection(name),
          onBulkAddTag: (name) => void bulkAddTag(name),
          onBulkRemoveTag: (name) => void bulkRemoveTag(name),
          onBulkRemoveAllTags: () => void bulkRemoveAllTags(),
          onClearSelection: clearSelection,
          onClearHidden: clearHiddenSelection,
          onSelectAllVisible: selectAllVisible,
          onClosePanel: () => {
            setBulkPanel(null);
            setBulkDeleteTarget(null);
            setBulkError(null);
          },
          onCollectionDraftChange: setBulkCollectionDraft,
          onConfirmDelete: () => void bulkDeleteSelected(),
          onRestoreSelected: view.trash ? () => trashActions.restoreSelected([...selectedIds]) : undefined,
          onDeletePermanently: view.trash ? () => {
            const ids = trashedItems.filter((item) => selectedIds.has(item.id)).map((item) => item.id);
            trashActions.requestDeleteSelected(ids, ids.filter((id) => !visibleSelectionIds.has(id)).length);
          } : undefined,
          onOpenPanel: (panel) => {
            setBulkError(null);
            setBulkDeleteTarget(panel === "delete" ? { ids: [...selectedIds], hiddenCount: hiddenSelectedCount } : null);
            setBulkPanel(panel);
          },
          onTagDraftChange: setBulkTagDraft,
        }}
      />
  );

  return (
    <LibraryNavigationProvider
      generation={navigationGeneration}
      generationRef={navigationGenerationRef}
    >
      <div className="relative flex h-full min-h-0 overflow-hidden bg-bg-shell py-2.5 pe-2.5 max-md:ps-2.5">
        <LibraryShell
          panelOpen={panelOpen}
          previewOpen={reviewOpen || previewOpen || pathname.startsWith("/items/")}
          panelReady={panelReady}
          onPanelOpenChange={onPanelOpenChange}
          browseCollectionId={browseCollectionId}
          browseUnsorted={browseUnsorted}
          browseTrash={Boolean(view.trash)}
          trashCount={trashedItems.length}
          onGoTrash={() => updateView({ trash: true, collection: null, tag: null, type: null, unsorted: false, item: null, slide: 0, q: "" }, "push")}
          onEmptyTrash={() => trashActions.requestEmpty(trashedItems)}
          browseType={browseType}
          browseTagId={browseTagId}
          collectionsView={Boolean(view.collections)}
          tagsView={Boolean(view.tags)}
          onGoCollections={() => updateView({ collections: true, tags: false, collection: null, unsorted: false, type: null, tag: null, trash: false, item: null, slide: 0, q: "" }, "push")}
          onGoTags={() => updateView({ tags: true, collections: false, collection: null, unsorted: false, type: null, tag: null, trash: false, item: null, slide: 0, q: "" }, "push")}
          collections={orderedCollections}
          pinnedCollectionIds={pinnedCollectionIds}
          tags={tags}
          sidebarCounts={sidebarCounts}
          dropTargetCollectionId={dropTargetCollectionId}
          collectionManageError={collectionManageError}
          dragError={dragError}
          mutationBusy={mutationBusy}
          libraryLoading={loadState === "loading"}
          onGoHome={() =>
            updateView(
              { collections: false, tags: false, trash: false, collection: null, unsorted: false, type: null, tag: null, q: "", item: null, slide: 0 },
              "push",
            )
          }
          onGoAll={() =>
            updateView(
              { collections: false, tags: false, trash: false, collection: null, unsorted: false, type: null },
              "push",
            )
          }
          onGoUnsorted={() =>
            updateView({ trash: false, unsorted: true, collection: null }, "push")
          }
          onGoCollection={(id) => updateView({ trash: false, collection: id }, "push")}
          onGoTag={(id) => updateView({ trash: false, tag: id }, "push")}
          onCollectionDragOver={handleCollectionDragOver}
          onCollectionDragLeave={() => setDropTargetCollectionId(null)}
          onCollectionDrop={handleCollectionDrop}
          onRenameCollection={(id, name) => void renameCollectionById(id, name)}
          onTogglePinnedCollection={(id) => void togglePinnedCollection(id)}
          onMovePinnedCollection={(sourceId, targetId) =>
            void reorderPinnedCollection(sourceId, targetId)
          }
          onDeleteCollection={(id) => {
            setCollectionManageError(null);
            setCollectionDeleteDestination("unsorted");
            setPendingCollectionDeleteId(id);
          }}
          onDeleteTag={(id) => {
            setTagManageError(null);
            setPendingTagDeleteId(id);
          }}
          recentItems={recentItems}
        />

        <div data-library-panel className="library-panel flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-bg-canvas shadow-panel">
        {topBar}
        {agentReview.offer && !view.trash && !view.collections && !view.tags ? <div className="px-3 pb-4 sm:px-6">
          <Link href="/review" className={buttonClassName({ size: "lg" })}>{tView("reviewAgentChanges", { agent: agentReview.offer.agentName })}</Link>
          <p className="mt-2 text-xs text-text-secondary">{tView("agentSuggested", { agent: agentReview.offer.agentName, count: agentReview.offer.items })}</p>
        </div> : null}
        {browseUnsorted && !view.trash && !view.collections && !view.tags ? <div className="px-3 pb-4 sm:px-6">
          <Button ref={reviewButtonRef} aria-haspopup="dialog" disabled={loadState !== "ready" || mutationBusy || previewOpen || items.every(item => item.collectionIds.length > 0)} size="lg" onClick={() => setReviewOpen(true)}>{tView("reviewUnsorted")}</Button>
          <p className="mt-2 text-xs text-text-secondary">{tView("reviewUnsortedHint")}</p>
        </div> : null}
        {reviewOpen ? <UnsortedReview items={items} collections={collections} tags={tags} onClose={() => setReviewOpen(false)} onOpenItem={openInspect} returnFocus={() => reviewButtonRef.current ?? libraryHeadingRef.current} /> : null}
        <main className="flex min-h-0 min-w-0 flex-1 flex-col" aria-labelledby="library-heading" aria-busy={loadState === "loading" || documentSearch.pending}>
        <ScrollPanel className="min-h-0 min-w-0 flex-1" viewportRef={mainScrollRef}
          viewportClassName="scroll-fade px-3 pb-6 sm:px-6 [--scroll-fade-edge-opacity:0.35]">

          <BackupStatusNotice />
          {loadState === "error" ? (
            <p className="text-sm text-text-danger" role="alert">
              {tView("loadError")}
              {" "}<Button size="sm" onClick={() => setLoadAttempt(attempt => attempt + 1)}>{tView("retry")}</Button>
            </p>
          ) : (
            <LibraryLayoutTransition><LibraryStartupContent loading={loadState === "loading"} layout={browseLayout} columns={view.listColumns ?? "auto"}
              kind={view.collections ? "collections" : view.tags ? "tags" : "items"}>
              {documentSearch.error || documentSearch.unavailable > 0 ? <p role="status" className="mb-3 text-sm text-text-secondary">
                {documentSearch.error ? tView("searchFailed") : tView("searchUnavailable", { count: documentSearch.unavailable })}
                {" "}<Button size="sm" onClick={documentSearch.retry}>{tView("retrySearch")}</Button>
              </p> : null}
              {trashActions.notice ? <p role="status" className="mb-3 text-sm text-text-secondary">{trashActions.notice}</p> : null}
              {trashActions.error ? <p role="alert" className="mb-3 text-sm text-text-danger">{trashActions.error}</p> : null}
              {deleteError ? (
                <p className="mb-3 text-sm text-text-danger" role="alert">
                  {deleteError}
                </p>
              ) : null}
              {previewEnrichProgress?.kind === "welcome" &&
              previewEnrichProgress.done < previewEnrichProgress.total ? (
                <p
                  className="mb-3 text-sm text-text-secondary"
                  role="status"
                  aria-live="polite"
                >
                  {tView("fetchingPreviews", { done: previewEnrichProgress.done, total: previewEnrichProgress.total })}
                </p>
              ) : null}
              {view.collections || view.tags ? (
                <LibraryOrganizationOverview
                  key={view.collections ? "collections" : "tags"}
                  entries={overviewEntries}
                  layout={browseLayout}
                  kind={view.collections ? "collections" : "tags"}
                  query={searchQuery}
                  selectedIds={selectedIds}
                  busy={mutationBusy}
                  onToggleSelect={toggleItemSelected}
                  onDelete={requestOrganizationDelete}
                  hrefFor={(id) => libraryViewHref(pathname, mergeLibraryViewState(view, view.collections ? { collection: id, q: "", item: null, slide: 0 } : { tag: id, q: "", item: null, slide: 0 }))}
                  onOpen={(id) => updateView(view.collections ? { collection: id, q: "" } : { tag: id, q: "" }, "push")}
                />
              ) : visibleItems.length === 0 && documentSearch.pending ? null : visibleItems.length === 0 ? (
                <LibraryEmptyState
                  kind={emptyStateKind}
                  message={emptyStateMessage}
                  query={hasActiveSearch ? searchQuery : undefined}
                  scope={emptySearchScope}
                  onSearchEntireLibrary={searchEntireLibrary}
                  onClearFilters={clearFilters}
                  samples={{ onTry: sampleItems.add, busy: sampleItems.busy }}
                  bookmarks={{ onImport: bookmarksImport.start, busy: bookmarksImport.busy }}
                />
              ) : (
                <LibraryMainGrid
                  ref={libraryGridRef}
                  onPreviewOpenChange={setPreviewOpen}
                  visibleItems={visibleItems}
                  scopeKey={browseScopeKey}
                  heightScope={hasActiveSearch ? `${browseScopeKey}${SEARCH_SCOPE_MARKER}${normalizeSearchQuery(searchQuery)}` : browseScopeKey}
                  layout={browseLayout}
                  scrollRef={mainScrollRef}
                  listColumns={view.listColumns ?? "auto"}
                  renderItem={renderLibraryItem}
                  selectedIds={selectedIds}
                  onSelectIds={setSelectedIds}
                  keyboardDisabled={previewBusy}
                  suspendCardTransitions={reviewOpen}
                  previewEnabled={!view.trash}
                  onOpenItem={openInspect}
                  empty={
                    <LibraryEmptyState
                      kind={emptyStateKind}
                      message={emptyStateMessage}
                      query={hasActiveSearch ? searchQuery : undefined}
                      scope={emptySearchScope}
                      onSearchEntireLibrary={searchEntireLibrary}
                      onClearFilters={clearFilters}
                      samples={{ onTry: sampleItems.add, busy: sampleItems.busy }}
                  bookmarks={{ onImport: bookmarksImport.start, busy: bookmarksImport.busy }}
                    />
                  }
                />
              )}
            </LibraryStartupContent></LibraryLayoutTransition>
          )}
        </ScrollPanel>
        </main>
        <LibraryInspect
                item={inspectedItem}
                slide={view.slide}
                galleryError={galleryError}
                tagNames={
                  inspectedItem
                    ? resolveItemTags(inspectedItem, tagsById)
                    : []
                }
                collectionNames={
                  inspectedItem
                    ? resolveItemCollectionNames(inspectedItem, collectionsById)
                    : []
                }
                tagError={
                  inspectedItem && tagErrorItemId === inspectedItem.id
                    ? tagError
                    : null
                }
                collectionError={
                  inspectedItem && collectionErrorItemId === inspectedItem.id
                    ? collectionError
                    : null
                }
                onBrowseTag={(tagId) => updateView({ tag: tagId }, "push")}
                editing={
                  inspectedItem !== null && editingId === inspectedItem.id
                }
                pendingDelete={false}
                mutationBusy={mutationBusy}
                pendingMutation={pendingMutation}
                editDraft={editDraft}
                noteFormatDraft={noteFormatDraft}
                linkNoteDraft={linkNoteDraft}
                editTitleDraft={editTitleDraft}
                editImageTitleDraft={editImageTitleDraft}
                editError={editError ?? (editConflict || editMissingImageId ? tView("saveNoteFailed") : null)}
                setFirstEditField={(node) => {
                  firstEditFieldRef.current = node;
                }}
                onClose={closeInspect}
                onSlideChange={setInspectSlide}
                onAddImages={(files) => {
                  if (inspectedItem?.type === "image") {
                    void addImagesToItem(inspectedItem.id, files);
                  }
                }}
                onReplaceSlide={(file) => {
                  if (inspectedItem?.type === "image") {
                    void replaceInspectSlide(inspectedItem.id, file);
                  }
                }}
                onEditDraftChange={setEditDraft}
                onNoteFormatChange={setNoteFormatDraft}
                onLinkNoteChange={setLinkNoteDraft}
                onEditTitleChange={setEditTitleDraft}
                onEditImageTitleChange={setEditImageTitleDraft}
                onEditSaveShortcut={onEditSaveShortcut}
                onSaveNote={() => {
                  if (inspectedItem) {
                    void saveNoteEdit(inspectedItem.id, { content: editDraft, format: noteFormatDraft, base: noteBaseDraft });
                  }
                }}
                onSaveLink={() => {
                  if (inspectedItem) {
                    void saveLinkEdit(inspectedItem.id);
                  }
                }}
                onSaveImage={() => {
                  if (inspectedItem) {
                    void saveImageEdit(inspectedItem.id);
                  }
                }}
                onCancelEdit={() => clearEdit()}
                onAddTag={(name: string) => {
                  if (inspectedItem) {
                    void addTagToItem(inspectedItem.id, name);
                  }
                }}
                onRemoveTag={(tagId: string) => {
                  if (inspectedItem) {
                    void removeTagFromItem(inspectedItem.id, tagId);
                  }
                }}
                onAddCollection={(name: string) => {
                  if (inspectedItem) {
                    void addCollectionToItem(inspectedItem.id, name);
                  }
                }}
                onClearCollection={() => {
                  if (inspectedItem) void clearItemCollection(inspectedItem.id);
                }}
                onStartEdit={() => {
                  if (!inspectedItem) {
                    return;
                  }
                  const target = inspectedItem;
                  setDeleteError(null);
                  clearEditErrors();
                  setTagError(null);
                  setTagErrorItemId(null);
                  setCollectionError(null);
                  setCollectionErrorItemId(null);
                  setEditingId(target.id);
                  if (target.type === "note") {
                    setEditDraft(target.content);
                    setNoteBaseDraft({ content: target.content, format: target.format });
                    setNoteFormatDraft(target.format === "markdown" ? "markdown" : "plain");
                    setEditTitleDraft("");
                  } else if (target.type === "image") {
                    setEditDraft(target.caption);
                    setEditImageTitleDraft(target.title);
                    setEditTitleDraft(target.sourceUrl);
                  } else if (target.type === "link") {
                    setEditDraft(target.url);
                    setEditTitleDraft(target.title);
                    setLinkNoteDraft(target.noteContent ?? "");
                    setNoteFormatDraft(target.noteFormat === "markdown" ? "markdown" : "plain");
                  }
                }}
                onStartDelete={() => {
                  if (!inspectedItem) {
                    return;
                  }
                  clearEdit();
                  setDeleteError(null);
                  setTagError(null);
                  setTagErrorItemId(null);
                  setCollectionError(null);
                  setCollectionErrorItemId(null);
                  void moveItemToTrash(inspectedItem.id);
                }}
                tagSuggestions={tagSuggestions}
                collectionSuggestions={collectionSuggestions}
                pinVisible={
                  inspectedItem !== null && itemPinVisible(inspectedItem)
                }
                pinned={
                  inspectedItem !== null ? itemIsPinned(inspectedItem) : false
                }
                pinError={pinError}
                onTogglePin={() => {
                  if (inspectedItem) {
                    void togglePinItem(inspectedItem.id);
                  }
                }}
        />
        </div>
        {trashActions.dialog}
        {contextPackRequest ? <ContextPackDialog request={contextPackRequest} onClose={() => setContextPackRequest(null)} /> : null}
        <ConfirmDialog
          open={organizationDeleteOpen}
          title={organizationDeleteFolders ? tView("deleteFoldersTitle", { count: organizationDeleteCount }) : tView("deleteTagsTitle", { count: organizationDeleteCount })}
          description={organizationDeleteFolders
            ? organizationDelete.hiddenCount > 0 ? tView("deleteFoldersHiddenDescription", { hidden: organizationDelete.hiddenCount }) : tView("deleteFoldersDescription")
            : organizationDelete?.hiddenCount ? tView("deleteTagsHiddenDescription", { hidden: organizationDelete.hiddenCount }) : tView("deleteTagsDescription")}
          confirmLabel={organizationDeleteFolders ? tView("deleteFolders") : tView("deleteTags")}
          pendingLabel={tView("deleting")}
          busy={pendingMutation?.op === "bulk-delete"}
          error={organizationDeleteError}
          onConfirm={() => void confirmOrganizationDelete()}
          onOpenChange={open => {
            setOrganizationDeleteOpen(open);
            if (!open) setOrganizationDeleteError(null);
          }}
        >
          {organizationDelete?.kind === "collections" ? <CollectionDeleteOptions value={collectionDeleteDestination} busy={pendingMutation?.op === "bulk-delete"} onChange={setCollectionDeleteDestination} /> : null}
        </ConfirmDialog>
        <ConfirmDialog
          open={deleteCollectionTarget !== null}
          title={tView("deleteCollectionTitle")}
          description={deleteCollectionTarget ? tView("deleteCollectionDescription", { name: isolate(deleteCollectionTarget.name) }) : ""}
          confirmLabel={tView("deleteCollection")}
          pendingLabel={tView("deleting")}
          busy={pendingMutation?.op === "delete-collection"}
          error={collectionManageError}
          onConfirm={() => {
            if (deleteCollectionTarget) void deleteCollectionById(deleteCollectionTarget.id);
          }}
          onOpenChange={(open) => {
            if (!open) {
              setPendingCollectionDeleteId(null);
              setCollectionManageError(null);
            }
          }}
        >
          <CollectionDeleteOptions value={collectionDeleteDestination} busy={pendingMutation?.op === "delete-collection"} onChange={setCollectionDeleteDestination} />
        </ConfirmDialog>
        <ConfirmDialog
          open={deleteTagTarget !== null}
          title={tView("deleteTagTitle")}
          description={deleteTagTarget ? tView("deleteTagDescription", { name: isolate(deleteTagTarget.name) }) : ""}
          confirmLabel={tView("deleteTag")}
          pendingLabel={tView("deleting")}
          busy={pendingMutation?.op === "delete-tag"}
          error={tagManageError}
          onConfirm={() => {
            if (deleteTagTarget) void deleteTagById(deleteTagTarget.id);
          }}
          onOpenChange={(open) => {
            if (!open) {
              setPendingTagDeleteId(null);
              setTagManageError(null);
            }
          }}
        />
      </div>
    </LibraryNavigationProvider>
  );
}
