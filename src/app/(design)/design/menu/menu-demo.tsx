"use client";

import { buttonClassName, iconButtonClassName } from "@/components/ui/button";
import { ChevronDownIcon, CopyIcon, DeleteIcon, DownloadIcon, EditIcon, MoreIcon, PinIcon } from "@/components/ui/icons";
import { Menu } from "@/components/ui/menu";
import { menuItemClassName } from "@/components/ui/menu-item";
import { useTranslations } from "@/i18n/use-translations";
import { IN_PLACE, InlineLayer } from "../inline-layer";

const noop = () => {};

/** Which row an open look draws highlighted, as under the pointer or the arrow keys. */
export type MenuHighlight = "none" | "pin" | "edit" | "trash";

/** The item rows the demos share; `highlight` marks one row the way Base UI marks the active one. */
function MenuItems({ highlight = "none", twoLines = false }: { highlight?: MenuHighlight; twoLines?: boolean }) {
  const t = useTranslations("SiteDesign");
  const on = (row: MenuHighlight) => (row === highlight ? { "data-highlighted": "" } : {});
  return <>
    <Menu.Item className={menuItemClassName()} {...on("edit")}><EditIcon />{t("menu.edit")}</Menu.Item>
    <Menu.Item className={menuItemClassName()} {...on("pin")}><PinIcon />{t("menu.pin")}</Menu.Item>
    <Menu.Item className={menuItemClassName()}><CopyIcon />{t("menu.copyLink")}</Menu.Item>
    <Menu.Item className={menuItemClassName()} disabled><DownloadIcon />{t("menu.download")}</Menu.Item>
    {twoLines ? (
      <Menu.Item className={menuItemClassName({ layout: "none", className: "grid gap-0.5" })}>
        <span>{t("menu.recentlyAdded")}</span>
        <span className="text-xs text-text-secondary">{t("menu.recentlyAddedDetail")}</span>
      </Menu.Item>
    ) : null}
    <Menu.Separator />
    <Menu.Item className={menuItemClassName({ tone: "danger" })} {...on("trash")}><DeleteIcon />{t("menu.moveToTrash")}</Menu.Item>
  </>;
}

/** The real Menu from an icon button or a text button, with the skill's Menu assembly. Every value is invented. */
export function MenuDemo({ trigger }: { trigger: "icon" | "text" }) {
  const t = useTranslations("SiteDesign");
  return (
    <Menu.Root modal={false}>
      {trigger === "icon"
        ? <Menu.Trigger className={iconButtonClassName()} aria-label={t("menu.itemActions")}><MoreIcon /></Menu.Trigger>
        : <Menu.Trigger className={buttonClassName()}><span>{t("menu.actions")}</span><ChevronDownIcon /></Menu.Trigger>}
      <Menu.Portal>
        <Menu.Positioner align={trigger === "icon" ? "end" : "start"} sideOffset={4} collisionPadding={8} className="z-[60]">
          <Menu.Popup aria-label={t("menu.itemActions")} className="w-56">
            <MenuItems />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

/** The same Menu held open in place (InlineLayer), with one row highlighted. */
export function MenuOpenLook({ highlight, twoLines = false }: { highlight: MenuHighlight; twoLines?: boolean }) {
  const t = useTranslations("SiteDesign");
  return (
    <InlineLayer className={twoLines ? "h-96" : "h-80"}>
      {(container) => (
        <Menu.Root open onOpenChange={noop} modal={false}>
          <div className="flex justify-center pt-4">
            <Menu.Trigger className={iconButtonClassName()} aria-label={t("menu.itemActions")}><MoreIcon /></Menu.Trigger>
          </div>
          <Menu.Portal container={container}>
            <Menu.Positioner side="bottom" align="center" sideOffset={4} collisionAvoidance={IN_PLACE} className="z-[60]">
              <Menu.Popup aria-label={t("menu.itemActions")} className="w-60">
                <MenuItems highlight={highlight} twoLines={twoLines} />
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      )}
    </InlineLayer>
  );
}
