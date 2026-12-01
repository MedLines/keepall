"use client";

import { useState } from "react";
import { iconButtonClassName } from "@/components/ui/button";
import { ChevronDownIcon, DeleteIcon, LinkIcon, MoreIcon, NoteIcon, SelectionCheckedIcon } from "@/components/ui/icons";
import { Menu } from "@/components/ui/menu";
import { menuItemClassName } from "@/components/ui/menu-item";
import { useTranslations } from "@/i18n/use-translations";
import { CaptureTypeMenu } from "@/app/capture-type-menu";
import { IN_PLACE, InlineLayer } from "../inline-layer";

const noop = () => {};

/** The capture drawer's Save as menu (capture-type-menu.tsx), live. */
export function SaveAsMenuDemo() {
  const [value, setValue] = useState<"link" | "note">("link");
  return <CaptureTypeMenu value={value} disabled={false} onChange={setValue} />;
}

/**
 * A folder card's menu held open in place (InlineLayer): RowActionMenu's popup and native scroller
 * (row-action-menu.tsx) with the items library-organization-card.tsx gives it. RowActionMenu portals to the body,
 * so this is its composition with Menu's root, not modal; the trigger is the card's actions button.
 */
export function FolderMenuOpenLook({ highlight }: { highlight: "open" | "delete" }) {
  const t = useTranslations("LibraryOrganizationCard");
  const s = useTranslations("SiteDesign");
  const name = s("itemCard.collection");
  const on = (row: "open" | "delete") => (row === highlight ? { "data-highlighted": "" } : {});
  return (
    <InlineLayer className="h-56">
      {(container) => (
        <Menu.Root open onOpenChange={noop} modal={false}>
          <div className="flex justify-center pt-4">
            {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- library-organization-card.tsx's actions chrome, copied as is. */}
            <Menu.Trigger render={<button type="button" aria-label={t("actions", { name })} className="library-card-actions library-card-media-chrome relative flex size-11 items-center justify-center" />}>
              <MoreIcon className="size-4" />
            </Menu.Trigger>
          </div>
          <Menu.Portal container={container}>
            <Menu.Positioner align="center" sideOffset={4} collisionPadding={8} collisionAvoidance={IN_PLACE} className="z-[60]">
              <Menu.Popup aria-label={t("actionsFor", { name })} className="row-action-popup flex max-h-(--available-height) w-56 max-w-[calc(100vw-1rem)] flex-col overflow-hidden cursor-default">
                <div className="row-action-scroll ui-scrollbar-hidden scroll-fade flex min-h-0 flex-col overflow-y-auto overscroll-contain">
                  <Menu.Item className={menuItemClassName({ layout: "none", className: "w-auto items-center gap-2 outline-none" })} {...on("open")}><LinkIcon />{t("openInNewTab")}</Menu.Item>
                  <Menu.Separator />
                  <Menu.Item className={menuItemClassName({ tone: "danger", layout: "none", className: "w-auto items-center gap-2 outline-none" })} {...on("delete")}><DeleteIcon />{t("deleteFolder")}</Menu.Item>
                </div>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      )}
    </InlineLayer>
  );
}

/** The Save as menu held open in place, as capture-type-menu.tsx builds it, with Link chosen. */
export function SaveAsMenuOpenLook() {
  const t = useTranslations("Capture");
  return (
    <InlineLayer className="h-48">
      {(container) => (
        <Menu.Root open onOpenChange={noop} modal={false}>
          <div className="flex justify-center pt-4">
            <Menu.Trigger className={iconButtonClassName({ size: "sm" })} aria-label={t("changeType")}><ChevronDownIcon /></Menu.Trigger>
          </div>
          <Menu.Portal container={container}>
            <Menu.Positioner align="center" sideOffset={4} collisionPadding={8} collisionAvoidance={IN_PLACE} className="z-[80]">
              <Menu.Popup aria-label={t("saveAs")} className="w-44 max-w-[calc(100vw-1rem)]">
                <Menu.RadioGroup value="link">
                  {(["link", "note"] as const).map((type) => (
                    <Menu.RadioItem key={type} value={type} {...(type === "link" ? { "data-highlighted": "" } : {})}
                      className="ui-menu-item flex items-center gap-2 text-sm outline-none data-[highlighted]:bg-bg-active data-[disabled]:opacity-50">
                      {type === "link" ? <LinkIcon className="size-4" /> : <NoteIcon className="size-4" />}
                      <span>{t(`saveAsType.${type}`)}</span>
                      <Menu.RadioItemIndicator className="ms-auto"><SelectionCheckedIcon className="size-4" /></Menu.RadioItemIndicator>
                    </Menu.RadioItem>
                  ))}
                </Menu.RadioGroup>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      )}
    </InlineLayer>
  );
}
