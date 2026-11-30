"use client";

import type { ReactNode } from "react";
import { Button, IconButton, iconButtonClassName } from "@/components/ui/button";
import { CollectionIcon, CopyIcon, DeleteIcon, EditIcon, GridIcon, InboxIcon, LibraryIcon, ListIcon, LogoIcon, MoreIcon, PanelIcon, PinIcon, PlusIcon, SearchIcon, CloseIcon } from "@/components/ui/icons";
import { Menu, MENU_POPUP_CLASS, MENU_SEPARATOR_CLASS } from "@/components/ui/menu";
import { menuItemClassName } from "@/components/ui/menu-item";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { fieldClassName, TextField } from "@/components/ui/text-field";
import { useTranslations } from "@/i18n/use-translations";
import { cn } from "@/lib/utils";
import type { LinkItem } from "@/domain/link";
import type { NoteItem } from "@/domain/note";
import { LibraryCardContent, LibraryCardMetadata } from "@/app/library-card-content";
import { ItemTypeBadge, ItemTypeIcon } from "@/app/item-type-icon";

const noop = () => {};
// A fixed date keeps the server and the browser rendering the same "Edited …" line.
const EDITED = Date.UTC(2026, 9, 14, 12);
// The card shows the host and its favicon. A URL with user info never loads a favicon (linkFaviconUrls),
// so the card draws its link icon and the page asks no outside service for one.
const SAMPLE_LINK = "https://reader@tidepools.example/guide";

/**
 * The introduction's sample screen: a library view composed from the real components (buttons, field,
 * segmented control, menu, the library's card content and metadata), with a menu and a dialog laid
 * out beside it as they look when open. Every value is invented. The picture is inert, so its controls,
 * card headings and lists stay out of the focus order and the page outline; only the first card's menu
 * button is live, to open the real Menu. The Save button is the one exception to inert (see its comment).
 */
export function IntroScene() {
  const t = useTranslations("SiteDesign");
  const library = useTranslations("Library");
  const base = { tagIds: [], collectionIds: [], createdAt: EDITED, updatedAt: EDITED };
  const note: NoteItem = { ...base, id: "design-note", type: "note", title: t("intro.noteTitle"), content: t("intro.noteContent") };
  const link: LinkItem = {
    ...base, id: "design-link", type: "link", title: t("intro.linkTitle"), url: SAMPLE_LINK,
    previewStatus: "ready", previewTitle: t("intro.linkTitle"), previewDescription: t("intro.linkDescription"),
    previewImageUrl: "", previewAssetId: null, previewRetry: null, previewAttemptedAt: null,
  };
  const collections = [{ id: "reading", name: t("intro.collection") }];
  const tags = [{ id: "coast", name: t("intro.tagCoast") }, { id: "weekend", name: t("intro.tagWeekend") }];

  return (
    <figure className="flex flex-col gap-4">
      <div role="group" aria-label={t("intro.sceneLabel")} className="@container/scene overflow-hidden rounded-library-panel border border-border-control bg-bg-canvas shadow-panel">
        <div className="flex">
          <div inert className="hidden w-52 shrink-0 flex-col gap-0.5 bg-bg-shell p-3 @min-[46rem]/scene:flex">
            <div className="mb-4 flex items-center gap-1 px-2 pt-1 text-lg font-semibold tracking-heading"><LogoIcon className="size-7" /><span>keepall</span></div>
            <SidebarRow icon={<LibraryIcon className="size-4" />} label={library("allItems")} count={128} />
            <SidebarRow icon={<InboxIcon className="size-4" />} label={library("unsorted")} count={6} />
            <p className="mt-4 px-3 pb-1 text-xs font-medium text-text-secondary">{library("collections")}</p>
            <SidebarRow icon={<CollectionIcon className="size-4" />} label={t("intro.collection")} count={24} active />
            <SidebarRow icon={<CollectionIcon className="size-4" />} label={t("intro.collectionTwo")} count={9} />
            <SidebarRow icon={<DeleteIcon className="size-4" />} label={library("trash")} count={3} />
          </div>
          <div className="min-w-0 flex-1 p-3 @min-[34rem]/scene:p-5">
            <div data-toolbar-row className="flex items-center gap-2">
              <div inert className="contents">
                <IconButton size="lg" aria-label={t("intro.showSidebar")} className="@min-[46rem]/scene:hidden"><PanelIcon /></IconButton>
                <label className="relative min-w-0 flex-1 @min-[34rem]/scene:max-w-60">
                  <span className="sr-only">{t("intro.searchLabel")}</span>
                  <span className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-text-secondary"><SearchIcon className="size-4" /></span>
                  <input type="search" placeholder={t("intro.searchPlaceholder")} className={fieldClassName({ size: "lg", className: "w-full ps-10" })} />
                </label>
              </div>
              <div className="ms-auto flex items-center gap-2">
                <div inert className="contents">
                  <div className="hidden items-center gap-1 @min-[52rem]/scene:flex">
                    <span className="text-sm text-text-secondary">{t("intro.undoNotice")}</span>
                    <Button size="lg" variant="ghost">{t("intro.undo")}</Button>
                  </div>
                  <SegmentedControl
                    variant="icon"
                    label={t("intro.layout")}
                    value="grid"
                    onChange={noop}
                    className="hidden @min-[34rem]/scene:flex"
                    choices={[
                      { value: "grid", ariaLabel: t("intro.grid"), icon: <GridIcon /> },
                      { value: "list", ariaLabel: t("intro.list"), icon: <ListIcon /> },
                    ]}
                  />
                </div>
                {/* Hidden from assistive tech and the tab order like the inert parts, but left hit-testable: the
                    button spec (e2e/button-spec.spec.ts) reads its icon and label ink, and an inert button can't
                    be read. It is the scene's one icon-and-text button. */}
                <Button size="lg" variant="primary" aria-hidden="true" tabIndex={-1}><PlusIcon /><span>{t("intro.save")}</span></Button>
              </div>
            </div>
            <div inert className="mt-6 flex items-baseline gap-2 px-1">
              <p className="text-heading font-semibold tracking-heading">{t("intro.libraryTitle")}</p>
              <p className="text-sm text-text-secondary">{t("intro.itemCount", { count: 24 })}</p>
            </div>
            <ul className="mt-4 grid gap-3 @min-[34rem]/scene:grid-cols-2 @min-[52rem]/scene:grid-cols-3">
              <SceneCard actions={<CardMenu />}>
                <div className="library-card-media relative">
                  <div className="media-squircle grid h-36 place-items-center bg-bg-reading text-text-secondary"><ItemTypeIcon item={link} className="size-10" /></div>
                  <ItemTypeBadge item={link} />
                </div>
                <div className="library-card-footer library-card-footer-with-media">
                  <LibraryCardContent item={link} onOpen={noop} />
                  <LibraryCardMetadata collections={collections} tags={tags} onBrowseCollection={noop} onBrowseTag={noop} onRemoveTag={noop} />
                </div>
              </SceneCard>
              <SceneCard>
                <div className="library-card-footer">
                  <LibraryCardContent item={note} onOpen={noop} />
                  <LibraryCardMetadata collections={collections} tags={tags.slice(0, 1)} onBrowseCollection={noop} onBrowseTag={noop} onRemoveTag={noop} />
                </div>
              </SceneCard>
              <SceneCard className="hidden @min-[52rem]/scene:flex">
                <div className="library-card-footer">
                  <LibraryCardContent item={{ ...note, id: "design-note-2", title: t("intro.packingTitle"), content: t("intro.packingContent"), format: "markdown" }} onOpen={noop} />
                  <LibraryCardMetadata collections={collections} tags={[]} onBrowseCollection={noop} onBrowseTag={noop} onRemoveTag={noop} />
                </div>
              </SceneCard>
            </ul>
          </div>
        </div>
      </div>
      <div inert className="grid items-start gap-4 md:grid-cols-[16rem_minmax(0,1fr)]">
        <MenuSpecimen />
        <DialogSpecimen />
      </div>
      <figcaption className="text-center text-xs text-text-secondary">{t("intro.sceneCaption")}</figcaption>
    </figure>
  );
}

function SidebarRow({ icon, label, count, active = false }: { icon: ReactNode; label: string; count: number; active?: boolean }) {
  return (
    <div className={`control-squircle flex min-h-8 items-center gap-2 px-3 py-1 text-sm ${active ? "bg-bg-raised text-text-primary" : "text-text-secondary"}`}>
      {icon}<span className="min-w-0 flex-1 truncate">{label}</span><span className="text-xs">{count}</span>
    </div>
  );
}

function SceneCard({ children, actions, className = "" }: { children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <li className={cn("library-card group relative flex flex-col rounded-card px-2 pb-0.5 pt-2", className)}>
      <div inert className="contents">{children}</div>
      {actions}
    </li>
  );
}

/** The real Menu, opened from the card's corner. */
function CardMenu() {
  const t = useTranslations("SiteDesign");
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className={iconButtonClassName({ variant: "overlay", size: "sm", className: "absolute end-4 top-4 z-30" })} aria-label={t("intro.moreActions")}><MoreIcon /></Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={4} collisionPadding={8} className="z-[60]">
          <Menu.Popup aria-label={t("intro.moreActions")} className="w-56">
            <MenuItems />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

function MenuItems() {
  const t = useTranslations("SiteDesign");
  return <>
    <Menu.Item className={menuItemClassName()}><EditIcon />{t("intro.edit")}</Menu.Item>
    <Menu.Item className={menuItemClassName()}><PinIcon />{t("intro.pin")}</Menu.Item>
    <Menu.Item className={menuItemClassName()}><CopyIcon />{t("intro.copyLink")}</Menu.Item>
    <Menu.Separator />
    <Menu.Item className={menuItemClassName({ tone: "danger" })}><DeleteIcon />{t("intro.moveToTrash")}</Menu.Item>
  </>;
}

/** The menu's open look, laid flat on the page: the shared popup surface and item rows, without the popup behaviour. */
function MenuSpecimen() {
  const t = useTranslations("SiteDesign");
  return (
    <div aria-hidden="true" className={`${MENU_POPUP_CLASS} w-full`}>
      <div className={menuItemClassName()}><EditIcon />{t("intro.edit")}</div>
      <div className={menuItemClassName({ className: "bg-bg-active" })}><PinIcon />{t("intro.pin")}</div>
      <div className={menuItemClassName()}><CopyIcon />{t("intro.copyLink")}</div>
      <div className={MENU_SEPARATOR_CLASS} />
      <div className={menuItemClassName({ tone: "danger" })}><DeleteIcon />{t("intro.moveToTrash")}</div>
    </div>
  );
}

/** A dialog's open look, laid flat on the page: ModalDialog's header, field and footer on the popover surface. */
function DialogSpecimen() {
  const t = useTranslations("SiteDesign");
  return (
    <div className="ui-popover flex flex-col overflow-hidden">
      <div className="flex items-start gap-4 border-b border-border-control px-5 py-5 sm:px-6">
        <div className="min-w-0 flex-1">
          <p className="text-xl font-semibold text-text-primary">{t("intro.dialogTitle")}</p>
          <p className="mt-1 text-sm leading-relaxed text-text-secondary">{t("intro.dialogDescription")}</p>
        </div>
        <IconButton aria-label={t("button.close")}><CloseIcon /></IconButton>
      </div>
      <div className="px-5 py-5 sm:px-6">
        <TextField label={t("intro.nameLabel")} defaultValue={t("intro.nameValue")} size="md" />
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-border-control px-5 py-4 sm:px-6">
        <Button>{t("intro.cancel")}</Button>
        <Button variant="primary">{t("intro.saveName")}</Button>
      </div>
    </div>
  );
}
