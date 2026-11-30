"use client";

import { ContextMenu } from "@/components/ui/context-menu";
import { CopyIcon, DeleteIcon, ExternalLinkIcon, LinkIcon, PinIcon } from "@/components/ui/icons";
import { menuItemClassName } from "@/components/ui/menu-item";
import { useTranslations } from "@/i18n/use-translations";

/** A link card that opens the real ContextMenu on right-click or long press. The card and its actions are invented. */
export function ContextMenuDemo() {
  const t = useTranslations("SiteDesign");
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger render={<div />}>
        <div className="library-card flex w-72 max-w-full select-none flex-col gap-3 rounded-card p-4 text-start">
          <span className="media-squircle grid h-24 place-items-center bg-bg-reading text-text-secondary"><LinkIcon className="size-8" /></span>
          <span className="flex flex-col gap-0.5">
            <span className="text-sm font-medium text-text-primary">{t("contextMenu.cardTitle")}</span>
            <span className="text-xs text-text-card-meta">{t("contextMenu.cardHost")}</span>
          </span>
          <span className="text-xs text-text-secondary">{t("contextMenu.hint")}</span>
        </div>
      </ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner sideOffset={4} collisionPadding={8} className="z-[60]">
          <ContextMenu.Popup aria-label={t("contextMenu.menuLabel")} className="w-56">
            <ContextMenu.Item className={menuItemClassName()}><ExternalLinkIcon />{t("contextMenu.open")}</ContextMenu.Item>
            <ContextMenu.Item className={menuItemClassName()}><CopyIcon />{t("contextMenu.copyLink")}</ContextMenu.Item>
            <ContextMenu.Item className={menuItemClassName()}><PinIcon />{t("contextMenu.pin")}</ContextMenu.Item>
            <ContextMenu.Separator />
            <ContextMenu.Item className={menuItemClassName({ tone: "danger" })}><DeleteIcon />{t("contextMenu.moveToTrash")}</ContextMenu.Item>
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}
