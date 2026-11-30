"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useTranslations } from "@/i18n/use-translations";

export type ConfirmDialogDemoKind = "delete" | "trash" | "fails";

/** How long the demo pretends the action runs. */
const PENDING_MS = 1200;

/**
 * A danger-ghost entry point that opens the real ConfirmDialog. Confirming runs a pretend action: "delete" and
 * "trash" finish and close; "fails" ends on the dialog's error line. Every value is invented.
 */
export function ConfirmDialogDemo({ kind }: { kind: ConfirmDialogDemoKind }) {
  const t = useTranslations("SiteDesign");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const text = {
    delete: { trigger: t("confirmDialog.deleteConfirm"), title: t("confirmDialog.deleteTitle"), description: t("confirmDialog.deleteDescription"), confirm: t("confirmDialog.deleteConfirm"), pending: t("confirmDialog.deleting") },
    trash: { trigger: t("confirmDialog.trashConfirm"), title: t("confirmDialog.trashTitle"), description: t("confirmDialog.trashDescription"), confirm: t("confirmDialog.trashConfirm"), pending: t("confirmDialog.emptying") },
    fails: { trigger: t("confirmDialog.collectionConfirm"), title: t("confirmDialog.collectionTitle"), description: t("confirmDialog.collectionDescription"), confirm: t("confirmDialog.collectionConfirm"), pending: t("confirmDialog.deleting") },
  }[kind];

  function confirm() {
    setBusy(true);
    setError(null);
    timer.current = window.setTimeout(() => {
      setBusy(false);
      if (kind === "fails") setError(t("confirmDialog.error"));
      else setOpen(false);
    }, PENDING_MS);
  }

  return <>
    <Button variant="danger-ghost" onClick={() => { setError(null); setOpen(true); }}>{text.trigger}</Button>
    <ConfirmDialog
      open={open}
      busy={busy}
      error={error}
      title={text.title}
      description={text.description}
      confirmLabel={text.confirm}
      pendingLabel={text.pending}
      onConfirm={confirm}
      onOpenChange={setOpen}
    >
      {kind === "trash" ? <p className="text-sm text-text-secondary">{t("confirmDialog.trashDetails")}</p> : null}
    </ConfirmDialog>
  </>;
}
