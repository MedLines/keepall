"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type KeyboardEvent } from "react";
import { Dialog } from "@/components/ui/dialog";
import { SearchIcon } from "@/components/ui/icons";
import { menuItemClassName } from "@/components/ui/menu-item";
import { ScrollPanel } from "@/components/ui/scroll-panel";
import { isolate } from "@/i18n/bidi";
import { useTranslations } from "@/i18n/use-translations";
import { DESIGN_PAGES, designPath } from "@/app/design-site";
import { useOnDesignHost } from "./design-link";

/** Marks the search triggers, so focus can go back to the one on screen. */
export const SEARCH_TRIGGER_ATTRIBUTE = "data-design-search-trigger";

// Opening a page replaces the frame, trigger included; the next frame reads this on mount.
const searchFocus = { afterNavigation: false };

/** The search trigger on screen (the sidebar's on wide screens, the header's on narrow ones), if any. */
export function visibleSearchTrigger(): HTMLElement | null {
  return [...document.querySelectorAll<HTMLElement>(`[${SEARCH_TRIGGER_ATTRIBUTE}]`)].find((element) => element.offsetParent !== null) ?? null;
}

function requestSearchFocusAfterNavigation() {
  searchFocus.afterNavigation = true;
}

/** True once after search opened a page: the new frame then puts focus on its search trigger. */
export function takeSearchFocusRequest(): boolean {
  const requested = searchFocus.afterNavigation;
  searchFocus.afterNavigation = false;
  return requested;
}

/**
 * ⌘K search over the design pages, as a combobox: type to filter, arrows to move, Enter to open. Pages
 * that are not built yet are listed but cannot be opened. Closing returns focus to the search trigger.
 * Composed from Dialog, the field and menu item styles, like the library's jump palette.
 */
export function DesignSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useTranslations("SiteDesign");
  const router = useRouter();
  const onDesignHost = useOnDesignHost();
  const listId = useId();
  const optionId = (slug: string) => `${listId}-${slug || "introduction"}`;
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const needle = query.trim().toLowerCase();
  const results = DESIGN_PAGES
    .map((entry) => ({ entry, name: t(`pages.${entry.name}`), group: entry.group ? t(`groups.${entry.group}`) : null }))
    .filter(({ name, group }) => !needle || name.toLowerCase().includes(needle) || group?.toLowerCase().startsWith(needle));
  const openable = results.filter(({ entry }) => entry.built);
  const active = openable[Math.min(highlight, openable.length - 1)]?.entry.slug;

  function close(nextOpen: boolean) {
    onOpenChange(nextOpen);
    if (!nextOpen) {
      setQuery("");
      setHighlight(0);
    }
  }

  function openPage(slug: string) {
    requestSearchFocusAfterNavigation();
    router.push(designPath(slug, onDesignHost));
    close(false);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setHighlight((index) => (Math.min(index, openable.length - 1) + step + openable.length) % Math.max(openable.length, 1));
    } else if (event.key === "Enter" && active !== undefined) {
      event.preventDefault();
      openPage(active);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={close}>
      <Dialog.Portal>
        <Dialog.Backdrop className="ui-backdrop fixed inset-0 z-[80]" />
        <Dialog.Viewport className="fixed inset-0 z-[80] flex items-start justify-center p-4 pt-24">
          <Dialog.Popup finalFocus={() => visibleSearchTrigger() ?? true} className="confirm-dialog-popup ui-popover flex max-h-[min(30rem,calc(100dvh-8rem))] w-full max-w-120 flex-col overflow-hidden p-0 outline-none">
            <Dialog.Title className="sr-only">{t("searchTitle")}</Dialog.Title>
            <div className="flex items-center gap-2 border-b border-border-control px-4">
              <span className="shrink-0 text-text-secondary"><SearchIcon className="size-4" /></span>
              <input
                autoFocus
                role="combobox"
                aria-expanded="true"
                aria-autocomplete="list"
                aria-controls={listId}
                aria-activedescendant={active !== undefined ? optionId(active) : undefined}
                aria-label={t("searchTitle")}
                value={query}
                onChange={(event) => { setQuery(event.target.value); setHighlight(0); }}
                onKeyDown={onKeyDown}
                placeholder={t("searchPlaceholder")}
                className="h-12 min-w-0 flex-1 bg-transparent text-md text-text-primary outline-none placeholder:text-text-secondary"
              />
            </div>
            <ScrollPanel className="flex min-h-0 flex-1 flex-col" viewportClassName="scroll-fade min-h-0 flex-1 overscroll-contain" contentClassName="p-1.5">
              {results.length === 0 ? <p className="px-3 py-6 text-center text-sm text-text-secondary">{t("searchEmpty", { query: isolate(query.trim()) })}</p> : null}
              <div id={listId} role="listbox" aria-label={t("navigationTitle")}>
                {results.map(({ entry, name, group }) => entry.built ? (
                  <div
                    key={entry.slug}
                    id={optionId(entry.slug)}
                    role="option"
                    aria-selected={entry.slug === active}
                    data-highlighted={entry.slug === active ? "" : undefined}
                    onPointerMove={() => setHighlight(openable.findIndex((result) => result.entry.slug === entry.slug))}
                    onClick={() => openPage(entry.slug)}
                    className={menuItemClassName({ className: "cursor-pointer justify-between" })}
                  >
                    <span>{name}</span>
                    {group ? <span className="text-xs text-text-secondary">{group}</span> : null}
                  </div>
                ) : (
                  <div key={entry.slug} id={optionId(entry.slug)} role="option" aria-selected={false} aria-disabled="true" className={menuItemClassName({ className: "justify-between text-text-secondary" })}>
                    <span className="sr-only">{t("soonPage", { page: name })}</span>
                    <span aria-hidden="true" className="opacity-(--opacity-disabled)">{name}</span>
                    <span aria-hidden="true" className="text-xs opacity-(--opacity-disabled)">{t("soon")}</span>
                  </div>
                ))}
              </div>
            </ScrollPanel>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
