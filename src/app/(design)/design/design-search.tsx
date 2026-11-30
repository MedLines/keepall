"use client";

import { useRouter } from "next/navigation";
import { useState, type KeyboardEvent } from "react";
import { Dialog } from "@/components/ui/dialog";
import { SearchIcon } from "@/components/ui/icons";
import { menuItemClassName } from "@/components/ui/menu-item";
import { useTranslations } from "@/i18n/use-translations";
import { DESIGN_PAGES, designPath } from "@/app/design-site";
import { DesignLink, useOnDesignHost } from "./design-link";

/**
 * ⌘K search over the design pages: type to filter, arrows to move, Enter to open. Pages that are not
 * built yet are listed but cannot be opened. Composed from Dialog, the field and menu item styles.
 */
export function DesignSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useTranslations("SiteDesign");
  const router = useRouter();
  const onDesignHost = useOnDesignHost();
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

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setHighlight((index) => (Math.min(index, openable.length - 1) + step + openable.length) % Math.max(openable.length, 1));
    } else if (event.key === "Enter" && active !== undefined) {
      event.preventDefault();
      router.push(designPath(active, onDesignHost));
      close(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={close}>
      <Dialog.Portal>
        <Dialog.Backdrop className="ui-backdrop fixed inset-0 z-[80]" />
        <Dialog.Viewport className="fixed inset-0 z-[80] flex items-start justify-center p-4 pt-24">
          <Dialog.Popup className="confirm-dialog-popup ui-popover flex max-h-[min(30rem,calc(100dvh-8rem))] w-full max-w-120 flex-col overflow-hidden p-0 outline-none" onKeyDown={onKeyDown}>
            <Dialog.Title className="sr-only">{t("searchTitle")}</Dialog.Title>
            <div className="flex items-center gap-2 border-b border-border-control px-4">
              <span className="shrink-0 text-text-secondary"><SearchIcon className="size-4" /></span>
              <input
                autoFocus
                value={query}
                onChange={(event) => { setQuery(event.target.value); setHighlight(0); }}
                placeholder={t("searchPlaceholder")}
                aria-label={t("searchTitle")}
                className="h-12 min-w-0 flex-1 bg-transparent text-md text-text-primary outline-none placeholder:text-text-secondary"
              />
            </div>
            <ul className="ui-scrollbar min-h-0 flex-1 overflow-y-auto p-1.5">
              {results.length === 0 ? <li className="px-3 py-6 text-center text-sm text-text-secondary">{t("searchEmpty", { query: query.trim() })}</li> : null}
              {results.map(({ entry, name, group }) => (
                <li key={entry.slug}>
                  {entry.built ? (
                    <DesignLink
                      slug={entry.slug}
                      onClick={() => close(false)}
                      onMouseEnter={() => setHighlight(openable.findIndex((result) => result.entry.slug === entry.slug))}
                      data-highlighted={entry.slug === active ? "" : undefined}
                      className={menuItemClassName({ className: "justify-between" })}
                    >
                      <span>{name}</span>
                      {group ? <span className="text-xs text-text-secondary">{group}</span> : null}
                    </DesignLink>
                  ) : (
                    <div className={menuItemClassName({ className: "justify-between text-text-secondary" })}>
                      <span className="opacity-(--opacity-disabled)">{name}</span>
                      <span className="text-xs opacity-(--opacity-disabled)">{t("soon")}</span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
