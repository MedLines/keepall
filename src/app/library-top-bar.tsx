"use client";

import { useSyncExternalStore, type ReactNode, type Ref } from "react";
import { Tooltip } from "@/components/ui/primitives/tooltip";
import type {
  LibraryLayout,
  LibraryListColumns,
  LibrarySort,
  LibraryTypeSelection,
} from "@/domain/library-view";
import { useAppShortcuts } from "./use-app-shortcuts";
import { shortcutLabel } from "@/domain/keyboard-shortcuts";
import { openCaptureDialog } from "./capture-events";
import {
  LibraryBulkPanels,
  LibraryBulkToolbar,
  type LibraryBulkBarProps,
  type LibraryBulkToolbarProps,
} from "./library-bulk-bar";
import {
  CloseIcon,
  ColumnsIcon,
  DeleteIcon,
  DownloadIcon,
  EyeIcon,
  GridIcon,
  ListIcon,
  PlusIcon,
  RelevanceIcon,
  SearchIcon,
  SortAscIcon,
  SortDescIcon,
} from "@/components/ui/primitives/icons";
import type { LibrarySidebarCounts } from "./library-sidebar-counts";
import { LibraryTypeFilterMenu } from "./library-type-filter-menu";
import { ShellPanelIcon } from "./shell-panel-icon";
import { ShellTopMenu } from "@/components/ui/composed/shell-top-menu";
import { ThemeControl } from "./theme-control";
import { SegmentedControl } from "@/components/ui/primitives/segmented-control";
import { Button, IconButton } from "@/components/ui/primitives/button";
import { useTranslations } from "@/i18n/use-translations";

type Props = {
  headingRef: Ref<HTMLHeadingElement>;
  title: string;
  trash?: boolean;
  trashEmptyDisabled?: boolean;
  onEmptyTrash?: () => void;
  itemCount: number;
  searchQuery: string;
  searchPending?: boolean;
  onSearchChange: (value: string) => void;
  sort: LibrarySort;
  onSortChange: (sort: LibrarySort) => void;
  layout: LibraryLayout;
  onLayoutChange: (layout: LibraryLayout) => void;
  listColumns?: LibraryListColumns;
  onListColumnsChange?: (columns: LibraryListColumns) => void;
  onPreview?: () => void;
  previewDisabled?: boolean;
  /** Export the current results as a Context Pack. */
  onExport?: () => void;
  typeFilter: LibraryTypeSelection;
  typeCounts: LibrarySidebarCounts;
  onTypeFilterChange: (type: LibraryTypeSelection) => void;
  tagFilterName: string | null;
  searchPlaceholder?: string;
  typeFilterName: string | null;
  onClearSearchFilter: () => void;
  onClearTypeFilter: () => void;
  onClearTagFilter: () => void;
  onClearFilters: () => void;
  panelOpen: boolean;
  onPanelOpenChange: (open: boolean) => void;
  bulk?: LibraryBulkBarProps;
  selection?: LibraryBulkToolbarProps;
  /** Transient notice (undo) that borrows the action slot while nothing is selected. */
  notice?: ReactNode;
  collectionsView?: boolean;
  tagsView?: boolean;
  libraryLoading?: boolean;
  /** Shown while sample items are in the library: moves them all to Trash. */
  onRemoveSamples?: () => void;
  removeSamplesBusy?: boolean;
};

// Below Tailwind's `sm` (640px), where the heading line takes its phone layout.
const PHONE_QUERY = "(max-width: 639px)";

function subscribePhone(onChange: () => void) {
  if (typeof window.matchMedia !== "function") return () => {};
  const media = window.matchMedia(PHONE_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

const readPhone = () => typeof window.matchMedia === "function" && window.matchMedia(PHONE_QUERY).matches;
const readPhoneOnServer = () => false;

function LibraryBulkActions({ bulk, selection, notice }: { bulk: LibraryBulkBarProps | undefined; selection?: LibraryBulkToolbarProps; notice?: ReactNode }) {
  const toolbar = selection ?? bulk;
  // Selection actions own the slot; a pending notice reappears once it clears.
  if (toolbar && toolbar.count > 0) return <LibraryBulkToolbar {...toolbar} />;
  if (notice) return <>{notice}</>;
  return toolbar ? <LibraryBulkToolbar {...toolbar} /> : null;
}

export function LibraryTopBar({
  headingRef, title, itemCount, searchQuery, searchPending = false, onSearchChange,
  sort, onSortChange, layout, onLayoutChange, listColumns = "auto", onListColumnsChange, onPreview, previewDisabled = false, onExport, panelOpen, onPanelOpenChange,
  typeFilter, typeCounts, onTypeFilterChange, tagFilterName,
  searchPlaceholder, typeFilterName, onClearSearchFilter, onClearTypeFilter,
  onClearTagFilter, onClearFilters, bulk, selection, notice, collectionsView = false, tagsView = false, libraryLoading = false, trash = false, trashEmptyDisabled, onEmptyTrash,
  onRemoveSamples, removeSamplesBusy = false,
}: Props) {
  const t = useTranslations("LibraryTopBar");
  const tSamples = useTranslations("SampleItems");
  const common = useTranslations("Common");
  const withShortcut = (label: string, shortcut: string) => common("withShortcut", { label, shortcut: shortcutLabel(shortcut) });
  const shortcuts = useAppShortcuts({
    search: () => document.getElementById("library-search")?.focus(),
    toggleLayout: () => onLayoutChange(layout === "grid" ? "list" : "grid"),
  });
  const hasSearchFilter = searchQuery.trim().length > 0;
  const canSortByRelevance = hasSearchFilter && !collectionsView && !tagsView;
  const hasFilters = hasSearchFilter || typeFilterName !== null || tagFilterName !== null;
  // Mirrors LibraryBulkActions: the slot shows something only for a selection or a notice.
  const actionSlotBusy = ((selection ?? bulk)?.count ?? 0) > 0 || Boolean(notice);

  // Below a 44rem toolbar these follow search on the first line, before the view controls, so they render there
  // too: each copy shows at one width only, and the reading and tab order follow what is on screen.
  const topActions = (
    <>
      <ThemeControl compact />
      {trash ? <Button disabled={trashEmptyDisabled} onClick={onEmptyTrash} variant="danger-ghost" size="lg" className="shrink-0"><DeleteIcon /><span>{t("emptyTrash")}</span></Button> : <Tooltip content={withShortcut(t("saveItem"), shortcuts.capture)} describe={false}>
        <Button
          aria-keyshortcuts={shortcuts.capture.replace(/Key|Digit/g, "").replace("Slash", "/")}
          variant="primary" size="lg" className="shrink-0"
          onClick={() => openCaptureDialog()}
        >
          <PlusIcon />
          <span className="max-sm:sr-only">{t("saveItem")}</span>
        </Button>
      </Tooltip>}
    </>
  );

  // On phones the filters sit under the heading line, after the action slot; they move in the DOM, not by CSS
  // order, so the tab order follows the screen.
  const phone = useSyncExternalStore(subscribePhone, readPhone, readPhoneOnServer);
  const activeFilters = hasFilters ? (
    <div className="flex min-w-0 flex-wrap items-center gap-2 max-sm:basis-full" role="group" aria-label={t("activeFilters")}>
      <span className="shrink-0 text-xs text-text-secondary">{t("filteredBy")}</span>
      {hasSearchFilter ? (
        <Button size="sm" className="min-w-0 max-w-full sm:max-w-80 justify-start" aria-label={t("removeSearch", { value: searchQuery })} onClick={() => clearWithSearchFocus(onClearSearchFilter)}>
          <span className="shrink-0">{t("searchChip")}</span><span aria-hidden="true">·</span><span className="min-w-0 truncate">{searchQuery}</span><CloseIcon />
        </Button>
      ) : null}
      {typeFilterName ? (
        <Button size="sm" className="min-w-0 max-w-full sm:max-w-80 justify-start" aria-label={t("removeType", { value: typeFilterName })} onClick={() => clearWithSearchFocus(onClearTypeFilter)}>
          <span className="shrink-0">{t("typeChip")}</span><span aria-hidden="true">·</span><span className="min-w-0 truncate">{typeFilterName}</span><CloseIcon />
        </Button>
      ) : null}
      {tagFilterName ? (
        <Button size="sm" className="min-w-0 max-w-full sm:max-w-80 justify-start" aria-label={t("removeTag", { value: tagFilterName })} onClick={() => clearWithSearchFocus(onClearTagFilter)}>
          <span className="shrink-0">{t("tagChip")}</span><span aria-hidden="true">·</span><span className="min-w-0 truncate">{tagFilterName}</span><CloseIcon />
        </Button>
      ) : null}
      {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- an underlined inline text link, not a button control */}
      <button type="button" className="px-2.5 py-1.5 text-xs font-medium text-text-primary underline-offset-4 hover:underline" onClick={() => clearWithSearchFocus(onClearFilters)}>{t("clearFilters")}</button>
    </div>
  ) : null;

  function clearWithSearchFocus(action: () => void) {
    document.getElementById("library-search")?.focus();
    action();
  }

  return (
    <header className="library-top-bar @container/toolbar relative z-40 flex shrink-0 flex-col gap-3 px-3 pb-6 pt-4 sm:px-6 sm:pt-6">
      <div data-toolbar-row className="flex flex-wrap items-center justify-between gap-2 @min-[44rem]/toolbar:flex-nowrap @min-[44rem]/toolbar:gap-3">
        {/* Below 44rem this group lets its parts join the row: the panel toggle, search, theme and Save item share the
            first line, and the view controls take the second. */}
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 @max-[44rem]/toolbar:contents @min-[44rem]/toolbar:flex-nowrap @min-[44rem]/toolbar:gap-3">
          <Tooltip content={panelOpen ? t("collapseSidebar") : t("expandSidebar")}>
            <IconButton
              size="lg"
              aria-label={panelOpen ? t("collapse") : t("expand")}
              aria-expanded={panelOpen}
              aria-controls="library-sidebar"
              onClick={() => onPanelOpenChange(!panelOpen)}
            >
              <ShellPanelIcon open={panelOpen} />
            </IconButton>
          </Tooltip>
          <div className="relative min-w-0 flex-1 sm:max-w-62.5 @min-[44rem]/toolbar:min-w-35">
            <label className="sr-only" htmlFor="library-search">{t("search")}</label>
            <span role="status" className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-text-secondary">
              <SearchIcon className={`size-4 transition-[visibility] duration-0 ${searchPending ? "invisible delay-200" : "visible"}`} />
              <span aria-hidden="true" className={`absolute inset-0 size-4 rounded-full border-2 border-current border-t-transparent transition-[visibility] duration-0 ${searchPending ? "visible delay-200 animate-spin motion-reduce:animate-none" : "invisible"}`} />
              <span className="sr-only">{searchPending ? t("searching") : ""}</span>
            </span>
            <input
              className="ui-field ui-field-lg w-full ps-10 pe-11 text-sm"
              aria-keyshortcuts={shortcuts.search.replace(/Key|Digit/g, "").replace("Slash", "/")}
              id="library-search"
              type="search"
              aria-description={collectionsView || tagsView ? undefined : t("searchHint")}
              placeholder={collectionsView ? t("searchCollections") : tagsView ? t("searchTags") : searchPlaceholder ?? (trash ? t("searchTrash") : t("searchLibrary"))}
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
            />
            {!searchQuery ? <kbd aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 max-w-[40%] -translate-y-1/2 truncate text-2xs text-text-secondary">{shortcutLabel(shortcuts.search)}</kbd> : null}
            {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- the search field's clear control sits inside the field */}
            {searchQuery ? <button type="button" aria-label={t("clearSearch")}
              className="control-shape-none group absolute end-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-none text-text-secondary focus-visible:outline-1 focus-visible:-outline-offset-4 focus-visible:outline-border-focus"
              onClick={() => clearWithSearchFocus(() => onSearchChange(""))}>
              <span className="flex size-7 items-center justify-center rounded-full group-hover:bg-bg-raised group-hover:text-text-primary"><CloseIcon className="size-4" /></span>
            </button> : null}
          </div>
          <div className="hidden shrink-0 items-center gap-2 @max-[44rem]/toolbar:ms-auto @max-[44rem]/toolbar:flex">
            {topActions}
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2 @max-[44rem]/toolbar:basis-full">
            {!collectionsView && !tagsView ? <LibraryTypeFilterMenu
              value={typeFilter}
              counts={typeCounts}
              loading={libraryLoading}
              onChange={onTypeFilterChange}
            /> : null}
            <ShellTopMenu<LibrarySort>
              ariaLabel={t("sort")}
              iconOnly
              value={!canSortByRelevance && sort === "relevance" ? "newest" : sort}
              options={[
                { value: "newest", label: t("newest"), icon: <SortDescIcon /> },
                ...(canSortByRelevance ? [{ value: "relevance" as const, label: t("relevance"), icon: <RelevanceIcon /> }] : []),
                { value: "oldest", label: t("oldest"), icon: <SortAscIcon /> },
              ]}
              onChange={onSortChange}
            />
            <SegmentedControl
              variant="icon"
              label={t("layout")}
              className="library-layout-switch"
              thumbClassName="library-layout-thumb"
              data-layout={layout}
              aria-keyshortcuts={shortcuts.toggleLayout.replace(/Key|Digit/g, "").replace("Slash", "/")}
              value={layout}
              onChange={onLayoutChange}
              choices={[
                { value: "grid", ariaLabel: t("gridView"), icon: <GridIcon />, tooltip: withShortcut(t("gridView"), shortcuts.toggleLayout) },
                { value: "list", ariaLabel: t("listView"), icon: <ListIcon />, tooltip: withShortcut(t("listView"), shortcuts.toggleLayout) },
              ]}
            />
            {layout === "list" && !collectionsView && !tagsView && onListColumnsChange ? <ShellTopMenu<LibraryListColumns>
              ariaLabel={t("columns")}
              iconOnly
              triggerIcon={<ColumnsIcon />}
              value={listColumns}
              options={[
                { value: "auto", label: t("columnsAuto") },
                { value: "1", label: t("columnCount", { count: 1 }) },
                { value: "2", label: t("columnCount", { count: 2 }) },
                { value: "3", label: t("columnCount", { count: 3 }) },
              ]}
              onChange={onListColumnsChange}
            /> : null}
            {!trash && !collectionsView && !tagsView && onPreview ? <Tooltip content={withShortcut(t("previewTooltip"), shortcuts.preview)}>
              <Button aria-keyshortcuts={shortcuts.preview.replace(/Key|Digit/g, "").replace("Slash", "/")} aria-label={t("preview")} aria-haspopup="dialog"
                size="lg" className="shrink-0"
                disabled={previewDisabled} onClick={onPreview}>
                <EyeIcon /><span className="hidden @min-[54rem]/toolbar:inline">{t("preview")}</span>
              </Button>
            </Tooltip> : null}
            {!trash && !collectionsView && !tagsView && onExport ? <Tooltip content={t("exportTooltip")}>
              <Button aria-label={t("export")} aria-haspopup="dialog"
                size="lg" className="shrink-0"
                disabled={previewDisabled} onClick={onExport}>
                <DownloadIcon /><span className="hidden @min-[54rem]/toolbar:inline">{t("export")}</span>
              </Button>
            </Tooltip> : null}
          </div>
        </div>
        <div className="flex shrink-0 items-center justify-end gap-3 @max-[44rem]/toolbar:hidden">
          {topActions}
        </div>
      </div>

      {/* On phones the heading, Remove sample items and the action slot share one 40px line: the slot hides while
          it has nothing to show, and Remove sample items gives way while it does. Active filters wrap below. */}
      <div data-library-toolbar-row className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 sm:flex-nowrap sm:justify-between sm:gap-2">
        <div data-library-toolbar-left className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 max-sm:contents sm:flex-1">
          {/* Remove sample items pulls its box back by its 12px padding inside a 24px gap: beside the count its label
              sits where it always did, and wrapped under the heading its label lines up with the heading. */}
          <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-2 max-sm:contents">
          <div className="flex min-w-0 items-center gap-3 max-sm:min-h-10 max-sm:flex-1">
          <h1 ref={headingRef} id="library-heading" tabIndex={-1} className="min-w-0 truncate text-2xl font-semibold leading-8.5 text-text-primary sm:text-display">
            {title}
          </h1>
          <span className="flex h-6 min-w-9 shrink-0 items-center justify-center rounded-control-sm bg-bg-raised px-2 text-xs tabular-nums text-text-secondary" aria-label={libraryLoading ? t("loadingItems") : t(collectionsView ? "collectionCount" : tagsView ? "tagCount" : "itemCount", { count: itemCount })}>
            {libraryLoading ? "…" : itemCount}
          </span>
          </div>
          {/* While busy the button keeps its label and width; aria-busy says it is working and clicks wait. The
              result, or a failure, appears in the notice slot. */}
          {onRemoveSamples ? <Button size="sm" variant="ghost" className={`-ms-3 shrink-0 ${actionSlotBusy ? "max-sm:hidden" : "max-sm:-me-3"}`} aria-busy={removeSamplesBusy || undefined}
            onClick={removeSamplesBusy ? undefined : onRemoveSamples}>
            {tSamples("removeButton")}
          </Button> : null}
          </div>

          {phone ? null : activeFilters}
        </div>

        {/* The full bulk row (library-bulk-bar.tsx) measures about 623px with size="sm" buttons and falls back to its
            compact menu when the slot is narrower. The slot grows to 40rem (the row plus ~17px) only from a 74rem toolbar
            (40rem + 0.5rem gap + 33.5rem), so the filters keep 33.5rem and narrower rows keep min(55%, 37rem). */}
        <div className={`flex h-10 min-w-0 shrink-0 justify-end sm:w-[min(55%,37rem)] @min-[74rem]/toolbar:w-160 ${actionSlotBusy ? "max-sm:max-w-3/5 max-sm:shrink" : "max-sm:hidden"}`}>
          <LibraryBulkActions bulk={bulk} selection={selection} notice={notice} />
        </div>
        {phone ? activeFilters : null}
      </div>

      <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {(selection ?? bulk)?.count ? t("selected", { count: (selection ?? bulk)?.count ?? 0, hidden: (selection ?? bulk)?.hiddenCount ?? 0 }) : t("noneSelected")}
      </span>

      {!selection && bulk && (bulk.panel !== null || bulk.error) ? <LibraryBulkPanels {...bulk} count={bulk.panelCount ?? bulk.count} hiddenCount={bulk.panelHiddenCount ?? bulk.hiddenCount} /> : null}
    </header>
  );
}
