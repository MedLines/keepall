"use client";

import { Menu } from "@/components/ui/primitives/menu";
import { useRef } from "react";
import type { OrganizationPreview } from "@/domain/organization-preview";
import type { LibraryLayout } from "@/domain/library-view";
import { LibraryFolderArtwork } from "./library-collections";
import { LibraryTagArtwork } from "./library-tags";
import { LibrarySelectionControl } from "./library-selection-control";
import { RowActionMenu } from "@/components/ui/composed/row-action-menu";
import { DeleteIcon, LinkIcon, MoreIcon } from "@/components/ui/primitives/icons";
import { menuItemClassName } from "@/components/ui/primitives/menu-item";
import { useTranslations } from "@/i18n/use-translations";

type Props = {
  entry: OrganizationPreview;
  kind: "collections" | "tags";
  layout: LibraryLayout;
  href: string;
  selected: boolean;
  selectionActive: boolean;
  busy: boolean;
  onToggleSelect: () => void;
  onOpen: () => void;
  onDelete: () => void;
  /** Holds the card's menu open in place and draws it into `menuContainer`, for the design site. */
  menuOpen?: boolean;
  menuContainer?: HTMLElement | null;
};

export function LibraryOrganizationCard({ entry: { organization, count, previews, itemTypes }, kind, layout, href, selected, selectionActive, busy, onToggleSelect, onOpen, onDelete, menuOpen, menuContainer }: Props) {
  const t = useTranslations("LibraryOrganizationCard");
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const folder = kind === "collections";
  return (
    <RowActionMenu
      label={t("actionsFor", { name: organization.name })}
      // oxlint-disable-next-line design-system/no-rebuilt-primitives -- the card's actions chrome over the media, not a button control
      trigger={<button type="button" aria-label={t("actions", { name: organization.name })} className="organization-actions library-card-actions library-card-media-chrome absolute end-4 top-4 z-30 flex size-11 items-center justify-center"><MoreIcon className="size-4" /></button>} triggerRef={triggerRef}
      disabled={busy}
      open={menuOpen}
      portalContainer={menuContainer}
      menu={() => <>
        <Menu.Item className={menuItemClassName({ layout: "none", className: "w-auto items-center gap-2 outline-none" })} render={<a href={href} target="_blank" rel="noopener noreferrer" />}><LinkIcon />{t("openInNewTab")}</Menu.Item>
        <Menu.Separator />
        <Menu.Item className={menuItemClassName({ tone: "danger", layout: "none", className: "w-auto items-center gap-2 outline-none" })} disabled={busy} onClick={onDelete}><DeleteIcon />{folder ? t("deleteFolder") : t("deleteTag")}</Menu.Item>
      </>}
    >
      {trigger => <li className="organization-card library-card relative min-w-0" data-kind={kind} data-selected={selected} data-selection-active={selectionActive}
        onClickCapture={event => {
          if (!selectionActive || (event.target as HTMLElement).closest("label[data-visible], .organization-actions-container")) return;
          if (!event.currentTarget.contains(event.target as Node)) return;
          event.preventDefault();
          event.stopPropagation();
          if (!busy) onToggleSelect();
        }}
      >
        <LibrarySelectionControl label={t("select", { name: organization.name })} className="organization-select library-card-media-chrome absolute start-4 top-4 z-20 flex size-11 items-center justify-center" visible={selected || selectionActive} selected={selected} disabled={busy} onToggle={onToggleSelect} />
        <a
          href={href}
          className={`collection-folder ${folder ? "" : "library-card library-tag-card"}`}
          aria-label={t("open", { name: organization.name, count })}
          onClick={event => {
            if (busy) { event.preventDefault(); return; }
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            onOpen();
          }}
        >
          {folder ? <LibraryFolderArtwork previews={previews} itemTypes={itemTypes} /> : <LibraryTagArtwork previews={previews} compact={layout === "list"} />}
          <span className="organization-copy">
            <span className="collection-folder-name" dir="auto">{organization.name}</span>
            <span className="collection-folder-count">{t("count", { count })}</span>
          </span>
        </a>
        {trigger ? <span className="organization-actions-container">{trigger}</span> : null}
      </li>}
    </RowActionMenu>
  );
}
