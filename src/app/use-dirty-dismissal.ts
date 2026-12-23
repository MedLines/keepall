"use client";

import { type FocusEvent, useRef, useState } from "react";
import { useTranslations } from "@/i18n/use-translations";
import { useUnsavedChangesGuard } from "./use-unsaved-changes-guard";

/**
 * Asks before an editor with unsaved changes closes: on Escape, a click outside, Back, a reload or a closed tab.
 * `dirty` is false while the editor is closed. A `busy` editor can't be dismissed, so Back does nothing until it is done.
 */
export function useDirtyDismissal(dirty: boolean, dismiss: () => void, busy = false) {
  const [confirming, setConfirming] = useState(false);
  const t = useTranslations("DirtyDismissal");
  const cancelRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement>(null);
  const guard = useUnsavedChangesGuard(dirty, () => {
    if (!busy) setConfirming(true);
    return !busy;
  });
  // A save that ends while the question is open leaves nothing to discard.
  if (confirming && !dirty) setConfirming(false);

  function rememberFocus(event: FocusEvent<HTMLElement>) {
    const target = event.target;
    if (target.matches("input, textarea, select, [contenteditable=true]")) {
      returnFocusRef.current = target;
    }
  }

  function requestDismiss(details: { cancel: () => void }) {
    if (!dirty) { dismiss(); return; }
    details.cancel();
    setConfirming(true);
  }

  return {
    requestDismiss,
    rememberFocus,
    confirmationProps: {
      open: confirming,
      title: t("title"),
      description: t("description"),
      confirmLabel: t("confirm"),
      cancelLabel: t("cancel"),
      cancelRef,
      returnFocusRef,
      onOpenChange: (open: boolean) => { setConfirming(open); if (!open) guard.kept(); },
      onConfirm: () => { setConfirming(false); dismiss(); guard.discarded(); },
    },
  };
}
