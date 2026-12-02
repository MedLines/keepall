"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/primitives/button";
import { ConfirmDialog } from "@/components/ui/composed/confirm-dialog";
import { useTranslations } from "@/i18n/use-translations";
import { isolate } from "@/i18n/bidi";
import type { CollectionDeleteDestination } from "@/persistence/collections";
import { ImportProgress } from "@/app/backup-panel";
import { CollectionDeleteOptions } from "@/app/collection-delete-options";
import { InlineLayer } from "../inline-layer";
import { useDesignTranslations } from "@/i18n/design";

// Each usage is a ConfirmDialog as its call site builds it, with the app's own copy; only the data is invented.
// The call sites act on the library (IndexedDB), which the design site never opens, so confirming here pretends.

/** How long the demo pretends the action runs. */
const PENDING_MS = 1200;
/** Invented counts for the Empty Trash and Replace library copy. */
const TRASH_COUNT = 12;
const RESTORE = { total: 120, completed: 38 };

/** The confirmations the page shows, each named for its call site. */
export type ConfirmUsage = "emptyTrash" | "deleteCollection" | "replaceLibrary";

type DialogState = { busy?: boolean; error?: string | null; cancelPending?: boolean };

/** The props one call site passes, in the given state. */
function useConfirmUsage(usage: ConfirmUsage) {
  const trash = useTranslations("TrashActions");
  const view = useTranslations("LibraryView");
  const backup = useTranslations("BackupPanel");
  const t = useDesignTranslations();
  const [destination, setDestination] = useState<CollectionDeleteDestination>("unsorted");
  return (state: DialogState, onCancelWhileBusy?: () => void) => {
    if (usage === "emptyTrash") {
      // library-trash-actions.tsx, "all" confirmation.
      return {
        title: trash("emptyTitle"), description: trash("emptyDescription", { count: TRASH_COUNT }),
        confirmLabel: trash("emptyTrash"), pendingLabel: trash("deleting"), children: null,
      };
    }
    if (usage === "deleteCollection") {
      // library.tsx, deleteCollectionTarget.
      return {
        title: view("deleteCollectionTitle"), description: view("deleteCollectionDescription", { name: isolate(t("confirmDialog.collectionName")) }),
        confirmLabel: view("deleteCollection"), pendingLabel: view("deleting"),
        children: <CollectionDeleteOptions value={destination} busy={Boolean(state.busy)} onChange={setDestination} />,
      };
    }
    // backup-panel.tsx, Replace library while the backup restores.
    return {
      title: backup("restoringTitle"), description: backup("restoringDescription", { count: RESTORE.total, name: t("confirmDialog.backupName") }),
      confirmLabel: backup("confirmReplacement"), pendingLabel: backup("operations.restore"),
      cancelLabel: backup("cancelImport"), onCancelWhileBusy,
      children: <ImportProgress progress={{ phase: "restoring-items", ...RESTORE }} cancelling={Boolean(state.cancelPending)} />,
    };
  };
}

/**
 * A live entry point that opens the call site's ConfirmDialog. Confirming pretends to run; `fails` ends on the
 * call site's own error line. The entry buttons are the call sites' (Empty Trash in the Trash top bar, Delete
 * collection in the collection's menu).
 */
export function ConfirmDialogDemo({ usage, fails = false }: { usage: Exclude<ConfirmUsage, "replaceLibrary">; fails?: boolean }) {
  const trash = useTranslations("TrashActions");
  const view = useTranslations("LibraryView");
  const props = useConfirmUsage(usage);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function confirm() {
    setBusy(true);
    setError(null);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setBusy(false);
      if (fails) setError(trash("actionFailed"));
      else setOpen(false);
    }, PENDING_MS);
  }

  return <>
    <Button variant="danger-ghost" onClick={() => { setError(null); setOpen(true); }}>
      {usage === "emptyTrash" ? trash("emptyTrash") : view("deleteCollection")}
    </Button>
    <ConfirmDialog open={open} busy={busy} error={error} {...props({ busy })} onConfirm={confirm} onOpenChange={(next) => { if (!next) setError(null); setOpen(next); }} />
  </>;
}

const noop = () => {};

/**
 * The call site's ConfirmDialog held open in place (InlineLayer, through the dialog's container) in a state the
 * app reaches: idle, busy, busy with Cancel still allowed (Replace library only), or after a failed attempt.
 */
export function ConfirmDialogOpenLook({ usage, state = "idle" }: { usage: ConfirmUsage; state?: "idle" | "busy" | "error" }) {
  const trash = useTranslations("TrashActions");
  const props = useConfirmUsage(usage);
  const busy = state === "busy";
  return (
    <InlineLayer className={`${usage === "emptyTrash" ? "h-80 max-sm:h-92" : "h-112 max-sm:h-136"} rounded-panel bg-bg-canvas`}>
      {(container) => (
        <ConfirmDialog open container={container} busy={busy} error={state === "error" ? trash("actionFailed") : null}
          {...props({ busy }, noop)} onConfirm={noop} onOpenChange={noop} />
      )}
    </InlineLayer>
  );
}
