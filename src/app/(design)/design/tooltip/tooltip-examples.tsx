"use client";

import { useState, type ReactElement } from "react";
import { Button, IconButton } from "@/components/ui/primitives/button";
import { CollectionIcon, EyeIcon, LibraryIcon, MoreIcon } from "@/components/ui/primitives/icons";
import { TOOLTIP_CLASS, TooltipPrimitive } from "@/components/ui/primitives/tooltip";
import { DEFAULT_SHORTCUTS, shortcutLabel } from "@/domain/keyboard-shortcuts";
import { useTranslations } from "@/i18n/use-translations";
import { cn } from "@/lib/utils";
import { PaletteSection } from "@/app/image-tool-results";
import { LibraryCardMetadata } from "@/app/library-card-content";
import { ShellPanelIcon } from "@/app/shell-panel-icon";
import { SHELL_NAV_ITEM, SHELL_NAV_ITEM_IDLE } from "@/app/shell-styles";
import { UndoNotice } from "@/app/undo-notice";
import { InlineLayer, IN_PLACE } from "../inline-layer";
import { useDesignTranslations } from "@/i18n/design";

export type HeldPlace = "expand" | "preview" | "collection" | "sidebar" | "inlineStart";

const SIDE = { expand: "bottom", preview: "bottom", collection: "top", sidebar: "inline-end", inlineStart: "inline-start" } as const;
const ALIGN = { expand: "items-start justify-center pt-2", preview: "items-start justify-center pt-2", collection: "items-end justify-center pb-2", sidebar: "items-center ps-4", inlineStart: "items-center justify-end pe-4" } as const;
const noop = () => {};

/**
 * A real tooltip held open beside the trigger it has in the app: Tooltip's parts portalled into an InlineLayer,
 * with the trigger left hit-testable for the button spec, out of the tab order. Flipping is off, so the
 * tooltip keeps its side wherever the page is scrolled.
 */
export function HeldTooltip({ place }: { place: HeldPlace }) {
  const topBar = useTranslations("LibraryTopBar");
  const common = useTranslations("Common");
  const library = useTranslations("Library");
  const site = useDesignTranslations();
  const collection = site("samples.collectionOne");
  const held: Record<HeldPlace, { content: string; trigger: ReactElement }> = {
    expand: { content: topBar("expandSidebar"), trigger: <IconButton size="lg" tabIndex={-1} aria-label={topBar("expand")} aria-expanded={false}><ShellPanelIcon open={false} /></IconButton> },
    preview: {
      content: common("withShortcut", { label: topBar("previewTooltip"), shortcut: shortcutLabel(DEFAULT_SHORTCUTS.preview) }),
      trigger: <Button size="lg" tabIndex={-1} aria-label={topBar("preview")} className="shrink-0"><EyeIcon /><span>{topBar("preview")}</span></Button>,
    },
    collection: {
      content: collection,
      // oxlint-disable-next-line design-system/no-rebuilt-primitives -- the card's metadata pill, as in library-card-content.tsx
      trigger: <button type="button" tabIndex={-1} className="library-card-metadata-pill max-w-full rounded-full" aria-label={collection}><CollectionIcon className="size-4 shrink-0" /><span className="truncate">{collection}</span></button>,
    },
    sidebar: {
      content: library("allItems"),
      // oxlint-disable-next-line design-system/no-rebuilt-primitives -- a collapsed sidebar row, as in library-shell.tsx
      trigger: <button type="button" tabIndex={-1} aria-label={library("allItems")} className={cn(`${SHELL_NAV_ITEM} ${SHELL_NAV_ITEM_IDLE} mx-auto size-10 justify-center px-0`)}><span className="flex size-4.5 shrink-0 items-center justify-center"><LibraryIcon /></span></button>,
    },
    inlineStart: { content: site("tooltip.captions.inlineStart"), trigger: <IconButton tabIndex={-1} aria-label={site("tooltip.captions.inlineStart")}><MoreIcon /></IconButton> },
  };
  const { content, trigger } = held[place];
  return (
    <InlineLayer measuredTrigger className={`flex h-28 ${ALIGN[place]} ${place === "collection" ? "text-xs text-text-secondary" : ""}`}>
      {(container) => (
        <TooltipPrimitive.Root open>
          <TooltipPrimitive.Trigger render={trigger} />
          <div inert>
            <TooltipPrimitive.Portal container={container}>
              <TooltipPrimitive.Positioner side={SIDE[place]} sideOffset={8} collisionAvoidance={IN_PLACE}>
                <TooltipPrimitive.Popup className={TOOLTIP_CLASS}>{content}</TooltipPrimitive.Popup>
              </TooltipPrimitive.Positioner>
            </TooltipPrimitive.Portal>
          </div>
        </TooltipPrimitive.Root>
      )}
    </InlineLayer>
  );
}

/** The real undo notice (undo-notice.tsx), paused so it stays; its Dismiss button has the tooltip. */
export function UndoExample() {
  const t = useTranslations("Library");
  const site = useDesignTranslations();
  const [shown, setShown] = useState(true);
  const label = site("samples.title");
  return shown
    ? <div className="w-full max-w-96"><UndoNotice message={t("movedToTrash", { count: 1, label })} undoLabel={t("undoMoveToTrash", { count: 1, label })} busy={false} paused onUndo={() => setShown(false)} onDismiss={() => setShown(false)} /></div>
    : <Button size="sm" onClick={() => setShown(true)}>{t("movedToTrash", { count: 1, label })}</Button>;
}

/** The real card metadata (library-card-content.tsx): the collection pill and the tag count, each with a tooltip. */
export function CardMetadataExample() {
  const site = useDesignTranslations();
  return (
    <div className="w-full max-w-72">
      <LibraryCardMetadata collections={[{ id: "reading", name: site("samples.collectionOne") }]}
        tags={[{ id: "coast", name: site("samples.tagOne") }, { id: "weekend", name: site("samples.tagTwo") }]}
        onBrowseCollection={noop} onBrowseTag={noop} onRemoveTag={noop} />
    </div>
  );
}

const PALETTE = ["#1f4e5f", "#3f8f8a", "#9cc9b8", "#e8d8b0", "#c8643b", "#5b3a29"];

/** The real colour palette (image-tool-results.tsx): swatches sharing one TooltipProvider. */
export function PaletteExample() {
  const [copied, setCopied] = useState<string | null>(null);
  return <div className="w-full max-w-80"><PaletteSection palette={PALETTE} copied={copied} allowLibrarySearch={false} onCopy={(value) => setCopied(value)} /></div>;
}


