"use client";

import { useState } from "react";
import { ImageIcon, LibraryIcon, LinkIcon, NoteIcon } from "@/components/ui/icons";
import { MENU_POPUP_CLASS } from "@/components/ui/menu";
import { MenuHoverList } from "@/components/ui/menu-hover-list";
import { menuItemClassName } from "@/components/ui/menu-item";
import { useTranslations } from "@/i18n/use-translations";
import { ShellTopMenu } from "@/app/shell-top-menu";

type Sort = "newest" | "oldest" | "title" | "edited";
type Show = "all" | "notes" | "links" | "images";

/** The top bar's sort select (ShellTopMenu, built on MenuHoverList) with text options. Every value is invented. */
export function SortSelectDemo() {
  const t = useTranslations("SiteDesign");
  const [value, setValue] = useState<Sort>("newest");
  return (
    <ShellTopMenu<Sort>
      ariaLabel={t("menuHoverList.sortLabel")}
      value={value}
      onChange={setValue}
      options={[
        { value: "newest", label: t("menuHoverList.newest") },
        { value: "oldest", label: t("menuHoverList.oldest") },
        { value: "title", label: t("menuHoverList.titleOrder") },
        { value: "edited", label: t("menuHoverList.edited") },
      ]}
    />
  );
}

/** The same select with an icon on every option. Every value is invented. */
export function ShowSelectDemo() {
  const t = useTranslations("SiteDesign");
  const [value, setValue] = useState<Show>("all");
  return (
    <ShellTopMenu<Show>
      ariaLabel={t("menuHoverList.showLabel")}
      value={value}
      onChange={setValue}
      options={[
        { value: "all", label: t("menuHoverList.allItems"), icon: <LibraryIcon /> },
        { value: "notes", label: t("menuHoverList.notes"), icon: <NoteIcon /> },
        { value: "links", label: t("menuHoverList.links"), icon: <LinkIcon /> },
        { value: "images", label: t("menuHoverList.images"), icon: <ImageIcon /> },
      ]}
    />
  );
}

/**
 * The select popup's open look, laid flat: the real MenuHoverList around plain rows, one marked
 * data-highlighted, so the list draws its gliding highlight under that row.
 */
export function HoverListSpecimen({ highlighted }: { highlighted: number }) {
  const t = useTranslations("SiteDesign");
  const labels = [t("menuHoverList.newest"), t("menuHoverList.oldest"), t("menuHoverList.titleOrder"), t("menuHoverList.edited")];
  return (
    <div aria-hidden="true" className={`${MENU_POPUP_CLASS} shell-select-popup w-full max-w-48 text-start`}>
      <MenuHoverList>
        {labels.map((label, index) => (
          <div key={label} data-highlighted={index === highlighted ? "" : undefined} className={menuItemClassName({ className: "shell-select-option" })}>{label}</div>
        ))}
      </MenuHoverList>
    </div>
  );
}
