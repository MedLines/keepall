"use client";

import { useEffect, useRef, useState } from "react";
import { CloseIcon } from "@/components/ui/primitives/icons";
import { useTranslations } from "@/i18n/use-translations";
import { Button, IconButton } from "@/components/ui/primitives/button";
import { Tooltip } from "@/components/ui/primitives/tooltip";

/** How long an undo offer stays on screen before it withdraws on its own. */
export const UNDO_NOTICE_TIMEOUT_MS = 6000;

const TICK_MS = 100;

type Props = {
  /** Sentence the notice states, for example `Moved “Fix this” to Trash.` */
  message: string;
  /** Accessible name of the undo button, naming what is restored. */
  undoLabel?: string;
  /** Visible text of the action button; "Undo" by default. A running job's notice uses "Cancel". */
  actionText?: string;
  /** A write is in flight; both actions wait. */
  busy: boolean;
  /** Hold the notice open, for example after a failed undo that needs a retry. */
  paused?: boolean;
  /** Without it the notice has no action button, only dismiss: a failure with nothing to undo. */
  onUndo?: () => void;
  onDismiss: () => void;
  /** Share of a running job that is done, 0 to 1. The bar shows it and the notice holds until the job ends. */
  progress?: number;
  /** Accessible name of the dismiss button; names the Trash notice by default. */
  dismissLabel?: string;
  /**
   * What screen readers announce in place of `message`. A running job passes a fixed sentence, so its changing
   * count stays on screen without queuing an announcement for every step.
   */
  announcement?: string;
};

/**
 * Undo offer shown in the library top bar's action slot after a move to Trash; never inside the scrolling content.
 *
 * Transient undo offer that lives in the top bar's action slot, so announcing a
 * move to Trash never pushes the library down. The countdown pauses while the
 * notice is hovered, focused, busy, or the page is hidden, and the notice never
 * withdraws itself while the keyboard is inside it.
 *
 * @import import { UndoNotice } from "@/app/undo-notice";
 */
export function UndoNotice({ message, undoLabel, actionText, busy, paused = false, onUndo, onDismiss, dismissLabel, progress, announcement }: Props) {
  const t = useTranslations("ShellBanners");
  const [remaining, setRemaining] = useState(UNDO_NOTICE_TIMEOUT_MS);
  const [held, setHeld] = useState(false);
  const [pageHidden, setPageHidden] = useState(false);
  const remainingRef = useRef(UNDO_NOTICE_TIMEOUT_MS);
  const dismissRef = useRef(onDismiss);

  useEffect(() => {
    dismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    const update = () => setPageHidden(document.visibilityState === "hidden");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  const waiting = busy || paused || held || pageHidden || progress !== undefined;

  useEffect(() => {
    if (waiting) return;
    const timer = window.setInterval(() => {
      remainingRef.current = Math.max(0, remainingRef.current - TICK_MS);
      setRemaining(remainingRef.current);
      if (remainingRef.current === 0) dismissRef.current();
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [waiting]);

  return (
    <div
      className="undo-notice control-squircle relative flex h-10 min-w-0 max-w-full items-center gap-1.5 border border-border-control bg-bg-control p-0.5 ps-3 text-xs"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHeld(false);
      }}
    >
      <p className="min-w-0 truncate text-text-secondary" role={announcement === undefined ? "status" : undefined}>{message}</p>
      {announcement === undefined ? null : <span className="sr-only" role="status">{announcement}</span>}
      {onUndo ? <Button
        size="sm"
        variant="ghost"
        className="shrink-0"
        aria-label={undoLabel}
        disabled={busy}
        onClick={onUndo}
      >
        {actionText ?? t("undo")}
      </Button> : null}
      <Tooltip content={t("dismiss")}>
        <IconButton
          size="sm"
          variant="ghost"
          aria-label={dismissLabel ?? t("dismissTrashNotice")}
          onClick={onDismiss}
        >
          <CloseIcon />
        </IconButton>
      </Tooltip>
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 bottom-0 h-0.5 overflow-hidden rounded-full bg-bg-raised motion-reduce:hidden">
        <span
          className="undo-notice-timer block h-full bg-text-secondary"
          style={{ transform: `scaleX(${progress ?? remaining / UNDO_NOTICE_TIMEOUT_MS})` }}
        />
      </span>
    </div>
  );
}
