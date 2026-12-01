"use client";

import { useState } from "react";
import type { NoteItem } from "@/domain/note";
import type { OrganizationPreview } from "@/domain/organization-preview";
import { useTranslations } from "@/i18n/use-translations";
import { CaptureTypeMenu } from "@/app/capture-type-menu";
import { LibraryOrganizationCard } from "@/app/library-organization-card";
import { InlineLayer } from "../inline-layer";

const noop = () => {};
// A fixed date keeps the server and the browser rendering the same artwork.
const EDITED = Date.UTC(2026, 9, 14, 12);

/** The capture drawer's Save as menu (capture-type-menu.tsx), live. */
export function SaveAsMenuDemo() {
  const [value, setValue] = useState<"link" | "note">("link");
  return <CaptureTypeMenu value={value} disabled={false} onChange={setValue} />;
}

/** Invented notes for the folder's artwork: notes draw from their text, so nothing is read from storage. */
function useFolderEntry(): OrganizationPreview {
  const s = useTranslations("SiteDesign");
  const note = (id: string, title: string, content: string): NoteItem => ({
    id, type: "note", title, content, tagIds: [], collectionIds: ["design-reading"], createdAt: EDITED, updatedAt: EDITED,
  });
  const previews = [note("design-folder-1", s("samples.title"), s("samples.shortNote")), note("design-folder-2", s("itemCard.title"), s("itemCard.description"))];
  return { organization: { id: "design-reading", name: s("itemCard.collection") }, count: 12, previews, itemTypes: ["note", "link"] };
}

/**
 * A folder card's menu held open in place: the real LibraryOrganizationCard (library-organization-card.tsx), its
 * RowActionMenu held open and drawn into an InlineLayer. Every action does nothing.
 */
export function FolderMenuOpenLook() {
  const entry = useFolderEntry();
  return (
    <InlineLayer className="h-80">
      {(container) => (
        <ul className="mx-auto w-60 pt-4">
          <LibraryOrganizationCard entry={entry} kind="collections" layout="grid" href="#" selected={false} selectionActive={false} busy={false}
            onToggleSelect={noop} onOpen={noop} onDelete={noop} menuOpen menuContainer={container} />
        </ul>
      )}
    </InlineLayer>
  );
}

/** The Save as menu held open in place: the real CaptureTypeMenu (capture-type-menu.tsx), with Link chosen. */
export function SaveAsMenuOpenLook() {
  return (
    <InlineLayer className="h-48">
      {(container) => (
        <div className="flex justify-center pt-4">
          <CaptureTypeMenu value="link" disabled={false} onChange={noop} open portalContainer={container} />
        </div>
      )}
    </InlineLayer>
  );
}
