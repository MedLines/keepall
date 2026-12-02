"use client";

import { captureStyles } from "./capture-styles";

import { ScrollArea } from "@/components/ui/primitives/scroll-area";
import { Dialog } from "@/components/ui/primitives/dialog";
import { useMemo, useState } from "react";
import { CloseIcon, SearchIcon } from "@/components/ui/primitives/icons";
import { useTranslations } from "@/i18n/use-translations";
import type { OrgNameSuggestion } from "@/domain/capture-org";
import { ScrollPanel } from "@/components/ui/primitives/scroll-panel";

type Props = {
  kind: "collection" | "tag";
  suggestions: OrgNameSuggestion[];
  selectedNames: string[];
  disabled: boolean;
  onChoose: (name: string) => void;
  onClose: () => void;
  returnFocus?: () => HTMLElement | null;
};

function filterSuggestions(
  suggestions: OrgNameSuggestion[],
  query: string,
): OrgNameSuggestion[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return suggestions;
  }

  return suggestions
    .filter((entry) => entry.name.toLowerCase().includes(normalized))
    .sort((left, right) => {
      const leftStarts = left.name.toLowerCase().startsWith(normalized);
      const rightStarts = right.name.toLowerCase().startsWith(normalized);
      return Number(rightStarts) - Number(leftStarts);
    });
}

export function CaptureOrgBrowser({
  kind,
  suggestions,
  selectedNames,
  disabled,
  onChoose,
  onClose,
  returnFocus,
}: Props) {
  const [query, setQuery] = useState("");
  const t = useTranslations("Organizer");
  const filtered = useMemo(
    () => filterSuggestions(suggestions, query),
    [query, suggestions],
  );
  const isCollection = kind === "collection";
  const title = isCollection ? t("chooseCollection") : t("chooseTag");
  const searchLabel = isCollection ? t("searchCollections") : t("searchTags");

  return (
    <Dialog.Root
      open
      onOpenChange={(open, eventDetails) => {
        if (open) {
          return;
        }
        if (disabled) {
          eventDetails.cancel();
          return;
        }
        onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="ui-backdrop fixed inset-0 z-[80]" />
        <Dialog.Viewport className="fixed inset-0 z-[80]">
          {/* The page-level scroll for a dialog taller than the screen; the dialog's own controls stay the tab stops. */}
          <ScrollPanel className="size-full" viewportProps={{ tabIndex: -1 }} contentClassName="grid place-items-center min-h-full p-4">
          <Dialog.Popup finalFocus={returnFocus} className={captureStyles["browse"]}>
            <div className={captureStyles["browse-header"]}>
              <div className={captureStyles["heading"]}>
                <Dialog.Title className={captureStyles["browse-title"]}>
                  {title}
                </Dialog.Title>
                <Dialog.Description className={captureStyles["browse-description"]}>
                  {t("browseDescription")}
                </Dialog.Description>
              </div>
              <Dialog.Close
                className={captureStyles["browse-close"]}
                aria-label={t("close")}
                disabled={disabled}
              >
                <CloseIcon />
              </Dialog.Close>
            </div>
            <div className="shrink-0 px-5 py-4">
              <label className="relative block" htmlFor={`capture-browse-${kind}`}>
                <span className="sr-only">{searchLabel}</span>
                <SearchIcon className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-text-secondary" />
                <input
                  autoFocus
                  className={captureStyles["browse-search"]}
                  id={`capture-browse-${kind}`}
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
            </div>
            <ScrollArea className="min-h-0 flex-1" viewportClassName="scroll-fade">
            <div className="px-3 pb-3">
              {filtered.length > 0 ? (
                <ul className="flex flex-col gap-1" aria-label={title}>
                  {filtered.map((entry) => {
                    const selected = selectedNames.includes(entry.name);
                    return (
                      <li key={entry.id}>
                        {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- a listbox row on ui-menu-item, not a button control */}
                        <button
                          className={`ui-menu-item flex w-full items-center justify-between text-start text-sm ${
                            selected ? "ui-selected" : ""
                          }`}
                          type="button"
                          aria-pressed={selected}
                          disabled={disabled}
                          onClick={() => {
                            onChoose(entry.name);
                            onClose();
                          }}
                        >
                          <span className="min-w-0 truncate">{entry.name}</span>
                          {selected ? (
                            <span className={captureStyles["browse-selected"]}>{t("selected")}</span>
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className={captureStyles["browse-empty"]}>
                  {t("noMatches")}
                </p>
              )}
            </div>
            </ScrollArea>
          </Dialog.Popup>
          </ScrollPanel>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
