"use client";

import { useState, type ReactNode } from "react";
import { RelevanceIcon, SortAscIcon, SortDescIcon } from "@/components/ui/primitives/icons";
import { useTranslations } from "@/i18n/use-translations";
import type { LibrarySort, LibraryTypeSelection } from "@/domain/library-view";
import { LibraryTypeFilterMenu } from "@/app/library-type-filter-menu";
import type { LibrarySidebarCounts } from "@/app/library-sidebar-counts";
import { ShellTopMenu } from "@/components/ui/composed/shell-top-menu";
import { InlineLayer, useOnScreen } from "../inline-layer";

/** The sort options library-top-bar.tsx passes while a search can sort by relevance. */
function useSortOptions(): { value: LibrarySort; label: string; icon: ReactNode }[] {
  const t = useTranslations("LibraryTopBar");
  return [
    { value: "newest", label: t("newest"), icon: <SortDescIcon /> },
    { value: "relevance", label: t("relevance"), icon: <RelevanceIcon /> },
    { value: "oldest", label: t("oldest"), icon: <SortAscIcon /> },
  ];
}

/** The library top bar's sort menu: the real ShellTopMenu, icon-only, as library-top-bar.tsx renders it. */
export function SortMenuDemo() {
  const t = useTranslations("LibraryTopBar");
  const [value, setValue] = useState<LibrarySort>("newest");
  return <ShellTopMenu<LibrarySort> ariaLabel={t("sort")} iconOnly value={value} options={useSortOptions()} onChange={setValue} />;
}

/** Invented library counts for the type filter. */
const COUNTS: LibrarySidebarCounts = {
  all: 128, unsorted: 6, pdfDocuments: 4,
  byType: { image: 42, video: 6, link: 37, note: 31, document: 12 },
  byCollectionId: {}, byTagId: {},
};

/** The library top bar's type filter: the real LibraryTypeFilterMenu (library-type-filter-menu.tsx). */
export function TypeFilterDemo() {
  const [value, setValue] = useState<LibraryTypeSelection>(null);
  return <LibraryTypeFilterMenu value={value} counts={COUNTS} onChange={setValue} />;
}

const noop = () => {};

/**
 * The sort menu held open in place: the real ShellTopMenu with the top bar's sort options, held open and drawn
 * into an InlineLayer. Opening highlights the selected row, so the list draws its gliding highlight under it.
 */
export function SortMenuOpenLook({ selected }: { selected: LibrarySort }) {
  const t = useTranslations("LibraryTopBar");
  const options = useSortOptions();
  const [setBox, onScreen] = useOnScreen();
  return (
    <div ref={setBox} className="w-full">
      <InlineLayer className="h-56">
        {(container) => (
          <div className="flex justify-center pt-4">
            <ShellTopMenu<LibrarySort> ariaLabel={t("sort")} iconOnly value={selected} options={options} onChange={noop}
              open={onScreen} portalContainer={container} />
          </div>
        )}
      </InlineLayer>
    </div>
  );
}
