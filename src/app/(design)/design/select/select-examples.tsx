"use client";

import { useState, type ReactNode } from "react";
import { buttonClassName } from "@/components/ui/primitives/button";
import { CheckIcon, ChevronDownIcon, ColumnsIcon, SortAscIcon, SortDescIcon } from "@/components/ui/primitives/icons";
import { MenuHoverList } from "@/components/ui/primitives/menu-hover-list";
import { menuItemClassName } from "@/components/ui/primitives/menu-item";
import { Select } from "@/components/ui/primitives/select";
import type { LibraryListColumns, LibrarySort, LibraryTypeSelection } from "@/domain/library-view";
import { useTranslations } from "@/i18n/use-translations";
import { LibraryTypeFilterMenu } from "@/app/library-type-filter-menu";
import type { LibrarySidebarCounts } from "@/app/library-sidebar-counts";
import { ShellTopMenu } from "@/components/ui/composed/shell-top-menu";
import { InlineLayer, useOnScreen } from "../inline-layer";

const noop = () => {};

function useSortOptions(): { value: LibrarySort; label: string; icon: ReactNode }[] {
  const t = useTranslations("LibraryTopBar");
  return [
    { value: "newest", label: t("newest"), icon: <SortDescIcon /> },
    { value: "oldest", label: t("oldest"), icon: <SortAscIcon /> },
  ];
}

/** The library top bar's sort menu (library-top-bar.tsx): an icon-only ShellTopMenu. */
export function SortMenu() {
  const t = useTranslations("LibraryTopBar");
  const [sort, setSort] = useState<LibrarySort>("newest");
  return <ShellTopMenu<LibrarySort> ariaLabel={t("sort")} iconOnly value={sort} options={useSortOptions()} onChange={setSort} />;
}

/** The list view's columns menu (library-top-bar.tsx). */
export function ColumnsMenu() {
  const t = useTranslations("LibraryTopBar");
  const [columns, setColumns] = useState<LibraryListColumns>("auto");
  return <ShellTopMenu<LibraryListColumns> ariaLabel={t("columns")} iconOnly triggerIcon={<ColumnsIcon />} value={columns}
    options={[
      { value: "auto", label: t("columnsAuto") },
      { value: "1", label: t("columnCount", { count: 1 }) },
      { value: "2", label: t("columnCount", { count: 2 }) },
      { value: "3", label: t("columnCount", { count: 3 }) },
    ]}
    onChange={setColumns} />;
}

const COUNTS: LibrarySidebarCounts = {
  all: 128, unsorted: 6, pdfDocuments: 9, byCollectionId: {}, byTagId: {},
  byType: { link: 54, note: 31, image: 27, video: 4, document: 12 },
};

/** The real type filter (library-type-filter-menu.tsx) with invented counts. */
export function TypeFilter() {
  const [value, setValue] = useState<LibraryTypeSelection>(null);
  return <LibraryTypeFilterMenu value={value} counts={COUNTS} onChange={setValue} />;
}

/**
 * The sort menu held open in the page: the real ShellTopMenu, held open and drawn into an InlineLayer. It opens
 * once the whole box is on screen, because an open Select scrolls its chosen item into view, which would
 * otherwise scroll the page on load.
 */
export function SortMenuHeldOpen() {
  const t = useTranslations("LibraryTopBar");
  const options = useSortOptions();
  const [setBox, onScreen] = useOnScreen();
  return (
    <div ref={setBox} className="w-full max-w-60">
      <InlineLayer className="flex h-40 justify-end">
        {(container) => (
          <ShellTopMenu<LibrarySort> ariaLabel={t("sort")} iconOnly value="newest" options={options} onChange={noop}
            open={onScreen} portalContainer={container} />
        )}
      </InlineLayer>
    </div>
  );
}

/** A Select with an sm (32px) trigger, which no screen uses yet. */
export function SmallSelect() {
  const options = useSortOptions();
  const t = useTranslations("LibraryTopBar");
  return (
    <Select.Root<LibrarySort> defaultValue="newest" items={options} modal={false}>
      <Select.Trigger aria-label={t("sort")} className={buttonClassName({ size: "sm" })}>
        <Select.Value />
        <ChevronDownIcon className="text-text-secondary" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner align="start" alignItemWithTrigger={false} sideOffset={8} collisionPadding={8} className="z-[90]">
          <Select.Popup className="shell-select-popup flex min-w-[max(9rem,var(--anchor-width))] flex-col overflow-hidden">
            <Select.List aria-label={t("sort")}>
              <MenuHoverList>
                {options.map((option) => (
                  <Select.Item key={option.value} value={option.value} className={menuItemClassName({ className: "shell-select-option" })}>
                    <Select.ItemText className="flex-1 whitespace-nowrap">{option.label}</Select.ItemText>
                    <Select.ItemIndicator><CheckIcon /></Select.ItemIndicator>
                  </Select.Item>
                ))}
              </MenuHoverList>
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
