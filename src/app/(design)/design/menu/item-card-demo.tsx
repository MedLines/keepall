"use client";

import { useRef } from "react";
import { MoreIcon } from "@/components/ui/primitives/icons";
import { useTranslations } from "@/i18n/use-translations";
import type { LinkItem } from "@/domain/link";
import { ItemContextMenu } from "@/app/item-context-menu";
import { ItemTypeBadge, ItemTypeIcon } from "@/app/item-type-icon";
import { LibraryCardContent, LibraryCardMetadata } from "@/app/library-card-content";
import { useDesignTranslations } from "@/i18n/design";

const noop = () => {};
// A fixed date keeps the server and the browser rendering the same "Edited …" line.
const EDITED = Date.UTC(2026, 9, 14, 12);
// A URL with user info never loads a favicon (linkFaviconUrls), so the card asks no outside service for one.
const SAMPLE_LINK = "https://reader@tidepools.example/guide";

/**
 * A library link card with its real actions: ItemContextMenu (item-context-menu.tsx) wired as library-item.tsx
 * wires it for a link, opened from the card's More button or by right-click. Every value is invented and every
 * action does nothing. The card sits at the top of a box tall enough for the whole menu below its More button, and
 * opening the menu brings that box into view, so the menu opens at full height instead of scrolling. `compact`
 * leaves the box out, for a page that shows the card where the menu has room around it anyway.
 */
export function ItemCardDemo({ compact = false }: { compact?: boolean }) {
  const t = useDesignTranslations();
  const menu = useTranslations("ItemMenu");
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const roomRef = useRef<HTMLDivElement | null>(null);
  const link: LinkItem = {
    id: "design-link", type: "link", title: t("itemCard.title"), url: SAMPLE_LINK, tagIds: ["coast"], collectionIds: ["reading"],
    createdAt: EDITED, updatedAt: EDITED, previewStatus: "ready", previewTitle: t("itemCard.title"), previewDescription: t("itemCard.description"),
    previewImageUrl: "", previewAssetId: null, previewRetry: null, previewAttemptedAt: null,
  };
  const collections = [{ id: "reading", name: t("itemCard.collection") }, { id: "recipes", name: t("itemCard.collectionTwo") }];
  const tags = [{ id: "coast", name: t("itemCard.tag") }, { id: "weekend", name: t("itemCard.tagTwo") }];
  const actionLabel = t("itemCard.title");

  return (
    <div ref={roomRef} className={`flex w-72 max-w-full flex-col ${compact ? "" : "min-h-140"}`}>
      <ul className="w-72 max-w-full">
        <ItemContextMenu
          title={actionLabel}
          trigger={
            // oxlint-disable-next-line design-system/no-rebuilt-primitives -- library-item.tsx's card actions chrome over the media, copied as is.
            <button type="button" ref={triggerRef} aria-label={menu("actionsFor", { title: actionLabel })}
              className="library-card-actions library-card-media-chrome library-card-corner-control library-card-corner-end absolute z-30 flex cursor-pointer items-center justify-center text-text-secondary hover:text-text-primary disabled:cursor-default">
              <MoreIcon className="size-4" />
            </button>
          }
          triggerRef={triggerRef}
          openHref={link.url}
          tags={tags} assignedTagIds={link.tagIds} tagError={null} onAddTag={noop} onRemoveTag={noop}
          collections={collections} assignedCollectionIds={link.collectionIds} collectionError={null} onMoveToCollection={noop} onClearCollection={noop}
          busy={false} disabled={false}
          onPreview={noop} onOpenFullItem={noop} onFetchPreview={noop} hasPreview onSaveArticle={noop}
          onEdit={noop} onOrganize={noop} onDelete={noop} onTogglePin={noop} pinned={false}
          onOpen={compact ? undefined : () => roomRef.current?.scrollIntoView({ block: "nearest" })}
        >
          {(trigger) => (
            <li className="library-item-root library-card group relative flex flex-col rounded-card px-2 pb-0.5 pt-2 text-start">
              {/* The card body is drawn, not used (its links lead into the app): the More button and right-click are live. */}
              <div inert className="pointer-events-none contents">
                <div className="library-card-media relative">
                  <div className="media-squircle grid h-36 place-items-center bg-bg-reading text-text-secondary"><ItemTypeIcon item={link} className="size-10" /></div>
                  <ItemTypeBadge item={link} />
                </div>
                <div className="library-card-footer library-card-footer-with-media">
                  <LibraryCardContent item={link} onOpen={noop} />
                  <LibraryCardMetadata collections={collections.slice(0, 1)} tags={tags.slice(0, 1)} onBrowseCollection={noop} onBrowseTag={noop} onRemoveTag={noop} />
                </div>
              </div>
              {trigger}
            </li>
          )}
        </ItemContextMenu>
      </ul>
    </div>
  );
}
