"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { iconButtonClassName } from "@/components/ui/button";
import { CheckIcon, RelevanceIcon, SortAscIcon, SortDescIcon } from "@/components/ui/icons";
import { MenuHoverList } from "@/components/ui/menu-hover-list";
import { menuItemClassName } from "@/components/ui/menu-item";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select } from "@/components/ui/select";
import { useTranslations } from "@/i18n/use-translations";
import type { LibrarySort, LibraryTypeSelection } from "@/domain/library-view";
import { LibraryTypeFilterMenu } from "@/app/library-type-filter-menu";
import type { LibrarySidebarCounts } from "@/app/library-sidebar-counts";
import { ShellTopMenu } from "@/app/shell-top-menu";
import { IN_PLACE, InlineLayer } from "../inline-layer";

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
 * The sort menu held open in place (InlineLayer): ShellTopMenu's Select, MenuHoverList and option rows
 * (shell-top-menu.tsx) with the top bar's sort options. ShellTopMenu can't be held open, so this is its
 * composition; opening highlights the selected row, so the list draws its gliding highlight under it.
 */
export function SortMenuOpenLook({ selected }: { selected: LibrarySort }) {
  const t = useTranslations("LibraryTopBar");
  const options = useSortOptions();
  const active = options.find((option) => option.value === selected) ?? options[0];
  // Opening scrolls the selected row into view, which would scroll the page to a box below the fold, so the
  // select opens once the whole box is on screen.
  const box = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const element = box.current;
    if (!element || typeof IntersectionObserver === "undefined") { setInView(true); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) { setInView(true); observer.disconnect(); }
    }, { threshold: 1 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} className="w-full">
      <InlineLayer className="h-56">
        {(container) => (
          <Select.Root<LibrarySort> open={inView} onOpenChange={noop} value={selected} items={options} modal={false}>
            <div className="flex justify-center pt-4">
              <Select.Trigger className={iconButtonClassName({ size: "lg" })} aria-label={t("sort")}>
                {active.icon}
                <span className="sr-only">{active.label}</span>
              </Select.Trigger>
            </div>
            <Select.Portal container={container}>
              <Select.Positioner align="center" alignItemWithTrigger={false} sideOffset={8} collisionPadding={8} collisionAvoidance={IN_PLACE} className="z-[90]">
                <Select.Popup className="shell-select-popup flex max-h-[min(24rem,var(--available-height))] min-w-[max(9rem,var(--anchor-width))] max-w-[calc(100vw-1rem)] flex-col overflow-hidden">
                  <ScrollArea className="flex min-h-0 flex-col" viewportClassName="min-h-0 flex-1">
                    <Select.List aria-label={t("sort")}>
                      <MenuHoverList>
                        {options.map((option) => (
                          <Select.Item key={option.value} value={option.value} label={option.label}
                            className={menuItemClassName({ className: `shell-select-option ${option.value === selected ? "font-medium" : ""}` })}>
                            {option.icon}
                            <Select.ItemText className="flex-1 whitespace-nowrap">{option.label}</Select.ItemText>
                            <span aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center">
                              {option.value === selected ? <CheckIcon className="size-4" /> : null}
                            </span>
                          </Select.Item>
                        ))}
                      </MenuHoverList>
                    </Select.List>
                  </ScrollArea>
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>
        )}
      </InlineLayer>
    </div>
  );
}
