"use client";

import type { Item } from "@/domain/item";
import { LibraryItemMedia } from "./library-item-media";
import { LibraryOrganizationLinkPreview } from "./library-organization-link-preview";
import { HashIcon, ImageIcon, LinkIcon, NoteIcon, VideoIcon } from "@/components/ui/primitives/icons";
import { useTranslations } from "@/i18n/use-translations";
import { useItemTitles } from "./use-item-titles";

const itemIcons = { note: NoteIcon, image: ImageIcon, link: LinkIcon, video: VideoIcon, document: NoteIcon };

export function LibraryTagArtwork({ previews, compact = false }: { previews: Item[]; compact?: boolean }) {
  const t = useTranslations("LibraryTags");
  return (
    <span className="library-card-media library-tag-stage" aria-hidden="true">
      {previews.length > 0 ? <span className="library-tag-previews" data-count={previews.length}>
        {previews.map(item => <TagItemPreview key={item.id} item={item} compact={compact} />)}
      </span> : <span className="library-tag-empty">{compact ? <HashIcon className="size-6" /> : t("noItems")}</span>}
    </span>
  );
}

function TagItemPreview({ item, compact }: { item: Item; compact: boolean }) {
  const titles = useItemTitles();
  const Icon = itemIcons[item.type];
  return <span className="library-tag-preview" data-type={item.type}>
    {compact ? <LibraryItemMedia item={item} compact /> : item.type === "note" ? <span className="library-tag-note">
      <span className="library-tag-note-heading"><Icon className="size-3.5" /><span>{titles.listTitle(item)}</span></span>
      <span className="library-tag-note-content">{item.content.slice(0, 400)}</span>
    </span> : item.type === "link" ? <LibraryOrganizationLinkPreview item={item} showType /> : <>
      <LibraryItemMedia item={item} compact />
      <span className="library-tag-preview-type"><Icon className="size-3.5" /></span>
    </>}
  </span>;
}
