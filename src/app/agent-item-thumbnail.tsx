"use client";

import type { Item } from "@/domain/item";
import { cn } from "@/lib/utils";
import { LibraryItemMedia } from "./library-item-media";
import { NoteIcon } from "@/components/ui/primitives/icons";

/** A 48px list thumbnail for an item an agent changed: its picture, or the note glyph. */
export function ItemThumbnail({ item, className }: { item: Item; className?: string }) {
  return (
    <div data-kind={item.type} className={cn("library-list-thumbnail media-squircle relative shrink-0 overflow-hidden bg-bg-reading", className)}>
      {item.type === "note"
        ? <span className="flex size-full items-center justify-center text-text-secondary"><NoteIcon className="size-5" /></span>
        : <LibraryItemMedia item={item} compact sharedTransition={false} />}
    </div>
  );
}
