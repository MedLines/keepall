"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useTranslations } from "@/i18n/use-translations";
import type { NoteItem } from "@/domain/note";
import { CaptureImportProgressDialog, type CaptureImportProgress } from "@/app/capture-import-progress";
import { CaptureLinkConflictDialog, type CaptureLinkConflict } from "@/app/capture-link-conflict-dialog";
import { NoteItemEditDialog } from "@/app/item-edit-dialog";
import { InlineLayer } from "../inline-layer";

// Each usage is the app's own dialog component (its ModalDialog inside) on invented data. Saving pretends: the
// real callers write to the library, which the design site never opens.

/** How long the demo pretends a save runs. */
const PENDING_MS = 1000;
// A fixed date keeps the server and the browser rendering the same values.
const EDITED = Date.UTC(2026, 9, 14, 12);

/** The dialogs the page shows, each named for the app component that owns it. */
export type ModalUsage = "editNote" | "linkConflict" | "importProgress";

function useFixtures() {
  const t = useTranslations("SiteDesign");
  const note: NoteItem = {
    id: "design-note", type: "note", title: t("modalDialog.noteTitle"), content: t("modalDialog.noteContent"),
    tagIds: [], collectionIds: [], createdAt: EDITED, updatedAt: EDITED,
  };
  const conflict: CaptureLinkConflict = {
    itemId: "design-link", existingCollectionName: t("modalDialog.collection"), nextCollectionName: t("modalDialog.collectionTwo"),
    existingTagNames: [t("modalDialog.tag")], nextTagNames: [t("modalDialog.tagTwo")], askCollection: true, askTags: true,
  };
  const progress: CaptureImportProgress = { stage: "saving", done: 7, total: 24, fileName: t("modalDialog.fileName"), saved: 6, failed: 1 };
  return { note, conflict, progress };
}

/** The usage's dialog, open, in the given state. */
function UsageDialog({ usage, open, busy, onClose, onSave }: { usage: ModalUsage; open: boolean; busy: boolean; onClose: () => void; onSave: () => void }) {
  const { note, conflict, progress } = useFixtures();
  if (usage === "editNote") return <NoteItemEditDialog item={note} open={open} busy={busy} error={null} onOpenChange={(next) => { if (!next) onClose(); }} onSave={onSave} />;
  if (usage === "linkConflict") return <CaptureLinkConflictDialog conflict={open ? conflict : null} busy={busy} onConfirm={onSave} onCancel={onClose} />;
  return <CaptureImportProgressDialog progress={open ? progress : null} cancelling={busy} onCancel={onClose} />;
}

/**
 * A live entry point that opens the app's dialog: the note editor from a card's Edit, the Already saved choice
 * the capture drawer asks, or the file import's progress. Saving pretends to run for a moment, then closes.
 */
export function ModalDialogDemo({ usage }: { usage: ModalUsage }) {
  const t = useTranslations("SiteDesign");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  function save() {
    setBusy(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { setBusy(false); setOpen(false); }, PENDING_MS);
  }
  return <>
    <Button onClick={() => setOpen(true)}>{t(`modalDialog.open.${usage}`)}</Button>
    <UsageDialog usage={usage} open={open} busy={busy} onClose={() => setOpen(false)} onSave={save} />
  </>;
}

const noop = () => {};

/**
 * The app's dialog held open in place (InlineLayer, whose DialogContainerContext its ModalDialog picks up). The
 * Already saved dialog names its radio groups, so a page shows it once: two copies would share one group.
 */
export function ModalDialogOpenLook({ usage, busy = false }: { usage: ModalUsage; busy?: boolean }) {
  return (
    <InlineLayer className={`${usage === "editNote" ? "h-184" : usage === "linkConflict" ? "h-160" : "h-124 max-sm:h-132"} rounded-panel bg-bg-canvas`}>
      {() => <UsageDialog usage={usage} open busy={busy} onClose={noop} onSave={noop} />}
    </InlineLayer>
  );
}
