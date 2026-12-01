"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useTranslations } from "@/i18n/use-translations";
import { InlineLayer } from "../inline-layer";

/**
 * delete, trash and fails run a pretend action on confirm (fails ends on the error line). busy and busyCancel
 * open while the action is already running; error opens on a failed attempt.
 */
export type ConfirmDialogDemoKind = "delete" | "trash" | "fails" | "busy" | "busyCancel" | "error";

/** How long the demo pretends the action runs. */
const PENDING_MS = 1200;
/** How long a dialog that opens busy stays busy, so the state can be read. */
const OPEN_BUSY_MS = 3000;

/**
 * A danger-ghost entry point that opens the real ConfirmDialog in one of its states. Every value is invented.
 */
export function ConfirmDialogDemo({ kind }: { kind: ConfirmDialogDemoKind }) {
  const t = useTranslations("SiteDesign");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cancelPending, setCancelPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const deleteText = { title: t("confirmDialog.deleteTitle"), description: t("confirmDialog.deleteDescription"), confirm: t("confirmDialog.deleteConfirm"), pending: t("confirmDialog.deleting") };
  const collectionText = { title: t("confirmDialog.collectionTitle"), description: t("confirmDialog.collectionDescription"), confirm: t("confirmDialog.collectionConfirm"), pending: t("confirmDialog.deleting") };
  const text = {
    delete: deleteText,
    trash: { title: t("confirmDialog.trashTitle"), description: t("confirmDialog.trashDescription"), confirm: t("confirmDialog.trashConfirm"), pending: t("confirmDialog.emptying") },
    fails: collectionText,
    busy: deleteText,
    busyCancel: deleteText,
    error: collectionText,
  }[kind];

  function run(ms: number, then: () => void) {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(then, ms);
  }

  function openDialog() {
    setCancelPending(false);
    setError(kind === "error" ? t("confirmDialog.error") : null);
    setBusy(kind === "busy" || kind === "busyCancel");
    setOpen(true);
    if (kind === "busy") run(OPEN_BUSY_MS, () => { setBusy(false); setOpen(false); });
    if (kind === "busyCancel") run(OPEN_BUSY_MS, () => setBusy(false));
  }

  function confirm() {
    setBusy(true);
    setError(null);
    run(PENDING_MS, () => {
      setBusy(false);
      if (kind === "fails" || kind === "error") setError(t("confirmDialog.error"));
      else setOpen(false);
    });
  }

  function cancelWhileBusy() {
    setCancelPending(true);
    run(PENDING_MS, () => { setBusy(false); setCancelPending(false); setOpen(false); });
  }

  return <>
    <Button variant="danger-ghost" onClick={openDialog}>{text.confirm}</Button>
    <ConfirmDialog
      open={open}
      busy={busy}
      error={error}
      title={text.title}
      description={text.description}
      confirmLabel={text.confirm}
      pendingLabel={text.pending}
      onCancelWhileBusy={kind === "busyCancel" ? cancelWhileBusy : undefined}
      cancelPending={cancelPending}
      onConfirm={confirm}
      onOpenChange={setOpen}
    >
      {kind === "trash" ? <p className="text-sm text-text-secondary">{t("confirmDialog.trashDetails")}</p> : null}
    </ConfirmDialog>
  </>;
}

const noop = () => {};

/** The states the page holds open in place. */
export type ConfirmDialogLookKind = "default" | "details" | "busy" | "busyCancel" | "error";

/**
 * The real ConfirmDialog held open in place (InlineLayer) in one state: drawn into the box through its
 * `container`, which also makes it not modal. Every value is invented.
 */
export function ConfirmDialogOpenLook({ kind }: { kind: ConfirmDialogLookKind }) {
  const t = useTranslations("SiteDesign");
  const busy = kind === "busy" || kind === "busyCancel";
  const text = kind === "details"
    ? { title: t("confirmDialog.trashTitle"), description: t("confirmDialog.trashDescription"), confirm: t("confirmDialog.trashConfirm") }
    : kind === "error"
      ? { title: t("confirmDialog.collectionTitle"), description: t("confirmDialog.collectionDescription"), confirm: t("confirmDialog.collectionConfirm") }
      : { title: t("confirmDialog.deleteTitle"), description: t("confirmDialog.deleteDescription"), confirm: t("confirmDialog.deleteConfirm") };
  return (
    <InlineLayer className="h-80 rounded-panel bg-bg-canvas">
      {(container) => (
        <ConfirmDialog
          open
          container={container}
          busy={busy}
          error={kind === "error" ? t("confirmDialog.error") : null}
          title={text.title}
          description={text.description}
          confirmLabel={text.confirm}
          pendingLabel={t("confirmDialog.deleting")}
          onCancelWhileBusy={kind === "busyCancel" ? noop : undefined}
          onConfirm={noop}
          onOpenChange={noop}
        >
          {kind === "details" ? <p className="text-sm text-text-secondary">{t("confirmDialog.trashDetails")}</p> : null}
        </ConfirmDialog>
      )}
    </InlineLayer>
  );
}
