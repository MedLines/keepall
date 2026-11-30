"use client";

import { buttonClassName, iconButtonClassName } from "@/components/ui/button";
import { ChevronDownIcon, CopyIcon, DeleteIcon, DownloadIcon, EditIcon, MoreIcon, PinIcon } from "@/components/ui/icons";
import { Menu } from "@/components/ui/menu";
import { menuItemClassName } from "@/components/ui/menu-item";
import { useTranslations } from "@/i18n/use-translations";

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
            <Menu.Item className={menuItemClassName()}><EditIcon />{t("menu.edit")}</Menu.Item>
            <Menu.Item className={menuItemClassName()}><PinIcon />{t("menu.pin")}</Menu.Item>
            <Menu.Item className={menuItemClassName()}><CopyIcon />{t("menu.copyLink")}</Menu.Item>
            <Menu.Item className={menuItemClassName()}><DownloadIcon />{t("menu.download")}</Menu.Item>
            <Menu.Separator />
            <Menu.Item className={menuItemClassName({ tone: "danger" })}><DeleteIcon />{t("menu.moveToTrash")}</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
