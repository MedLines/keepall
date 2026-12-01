"use client";

import { useRef } from "react";
import { ContextMenu } from "@/components/ui/context-menu";
import { CopyIcon, DeleteIcon, ExternalLinkIcon, LinkIcon, PinIcon } from "@/components/ui/icons";
import { Menu } from "@/components/ui/menu";
import { menuItemClassName } from "@/components/ui/menu-item";
import { useTranslations } from "@/i18n/use-translations";
import { IN_PLACE, InlineLayer } from "../inline-layer";

const noop = () => {};

/** The invented link card that is right-clicked. */
function Card() {
  const t = useTranslations("SiteDesign");
  return (
    <div className="library-card flex w-72 max-w-full select-none flex-col gap-3 rounded-card p-4 text-start">
      <span className="media-squircle grid h-24 place-items-center bg-bg-reading text-text-secondary"><LinkIcon className="size-8" /></span>
      <span className="flex flex-col gap-0.5">
        <span className="text-sm font-medium text-text-primary">{t("contextMenu.cardTitle")}</span>
        <span className="text-xs text-text-card-meta">{t("contextMenu.cardHost")}</span>
      </span>
      <span className="text-xs text-text-secondary">{t("contextMenu.hint")}</span>
    </div>
  );
}

function Items({ highlightCopy = false }: { highlightCopy?: boolean }) {
  const t = useTranslations("SiteDesign");
  return <>
    <ContextMenu.Item className={menuItemClassName()}><ExternalLinkIcon />{t("contextMenu.open")}</ContextMenu.Item>
    <ContextMenu.Item className={menuItemClassName()} {...(highlightCopy ? { "data-highlighted": "" } : {})}><CopyIcon />{t("contextMenu.copyLink")}</ContextMenu.Item>
    <ContextMenu.Item className={menuItemClassName()}><PinIcon />{t("contextMenu.pin")}</ContextMenu.Item>
    <ContextMenu.Separator />
    <ContextMenu.Item className={menuItemClassName({ tone: "danger" })}><DeleteIcon />{t("contextMenu.moveToTrash")}</ContextMenu.Item>
  </>;
}

/** A link card that opens the real ContextMenu on right-click or long press. The card and its actions are invented. */
export function ContextMenuDemo() {
  const t = useTranslations("SiteDesign");
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger render={<div />}><Card /></ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner sideOffset={4} collisionPadding={8} className="z-[60]">
          <ContextMenu.Popup aria-label={t("contextMenu.menuLabel")} className="w-56">
            <Items />
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}

/**
 * The context menu's open look, held in place (InlineLayer). ContextMenu is always modal, so holding it open
 * would hide the rest of the page; this uses Menu's root, not modal. The parts that draw are the same:
 * ContextMenu's Portal, Popup, Item and Separator are Menu's. Its positioner differs only in following the
 * pointer, so Menu's is anchored to a point inside the card where a right-click would land.
 */
export function ContextMenuOpenLook() {
  const t = useTranslations("SiteDesign");
  const point = useRef<HTMLSpanElement>(null);
  return (
    <InlineLayer className="h-96">
      {(container) => (
        <Menu.Root open onOpenChange={noop} modal={false}>
          <div className="flex justify-center p-4 sm:justify-start sm:ps-10">
            <div className="relative">
              <Card />
              <span ref={point} className="absolute start-8 top-28" />
            </div>
          </div>
          <Menu.Portal container={container}>
            <Menu.Positioner anchor={point} side="bottom" align="start" sideOffset={0} collisionPadding={8} collisionAvoidance={IN_PLACE} className="z-[60]">
              <Menu.Popup aria-label={t("contextMenu.menuLabel")} className="w-56">
                <Items highlightCopy />
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      )}
    </InlineLayer>
  );
}
