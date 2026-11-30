"use client";

// oxlint-disable-next-line design-system/wrapped-libraries -- the compare view needs a wide side-by-side dialog; switch to the Dialog wrapper when the Base UI wrappers land
import { Dialog } from "@base-ui/react/dialog";
import { useMemo, useRef, useState, type UIEvent } from "react";
import { Button, iconButtonClassName } from "@/components/ui/button";
import { ScrollPanel } from "@/components/ui/scroll-panel";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Tooltip } from "@/components/ui/tooltip";
import type { NoteFormat } from "@/domain/agent-changes";
import { diffLines, type NoteDiffRow } from "@/domain/note-diff";
import { isolate } from "@/i18n/bidi";
import { useTranslations } from "@/i18n/use-translations";
import { cn } from "@/lib/utils";
import { NoteContent } from "./note-content";
import { CloseIcon } from "@/components/ui/icons";

type Side = "now" | "after";
type Mode = "source" | "rendered";

export type NoteDiffViewProps = {
  open: boolean;
  onOpenChange(open: boolean): void;
  /** The item's title, as the review shows it. */
  title: string;
  before: string;
  after: string;
  format: NoteFormat;
  /** Whether the change is part of what applies; the toggle flips it through the review's own decision. */
  included?: boolean;
  /** Leave it out for a change already applied: the view then only compares. */
  onIncludedChange?(include: boolean): void;
  busy?: boolean;
  /** Starting view. Source shows each changed line. */
  initialMode?: Mode;
};

const CELL = "flex min-w-0 gap-2 px-2 py-0.5";
const GUTTER = "w-8 shrink-0 select-none text-end tabular-nums text-text-secondary";
const SIGN = "w-3 shrink-0 select-none text-center";

function beforeCell(row: NoteDiffRow) {
  if (row.kind === "added") return null;
  return { line: row.beforeLine, text: row.before, changed: row.kind !== "same" };
}

function afterCell(row: NoteDiffRow) {
  if (row.kind === "removed") return null;
  return { line: row.afterLine, text: row.after, changed: row.kind !== "same" };
}

function SourceCell({ cell, side, hidden }: { cell: { line: number; text: string; changed: boolean } | null; side: Side; hidden: boolean }) {
  const hide = hidden && "max-sm:hidden";
  // A line the other side has and this one doesn't: an empty slot keeps the rows aligned.
  if (!cell) return <div aria-hidden="true" className={cn("bg-bg-control max-sm:hidden", hide)} />;
  const tint = cell.changed ? (side === "now" ? "bg-bg-diff-removed" : "bg-bg-diff-added") : "";
  const textClass = "min-w-0 flex-1 whitespace-pre-wrap break-words text-text-primary no-underline";
  const content = cell.text || "\u200b";
  return (
    <div className={cn(CELL, tint, hide)}>
      <span aria-hidden="true" className={GUTTER}>{cell.line}</span>
      <span aria-hidden="true" className={cn(SIGN, side === "now" ? "text-text-diff-removed" : "text-text-diff-added")}>{cell.changed ? (side === "now" ? "−" : "+") : ""}</span>
      {!cell.changed ? <span dir="auto" className={textClass}>{content}</span>
        : side === "now" ? <del dir="auto" className={textClass}>{content}</del> : <ins dir="auto" className={textClass}>{content}</ins>}
    </div>
  );
}

/** Ties two scrollers together by how far through each one is, so rendered notes of different lengths stay level. */
function useScrollSync() {
  const panes = useRef<Record<Side, HTMLDivElement | null>>({ now: null, after: null });
  // The pane this hook last scrolled, and where to. Its echo scroll event matches that position; anything else is
  // the reader scrolling it.
  const driven = useRef<{ pane: HTMLDivElement; top: number } | null>(null);
  function onScroll(side: Side) {
    return (event: UIEvent<HTMLDivElement>) => {
      const from = event.currentTarget;
      const echo = driven.current;
      driven.current = null;
      if (echo?.pane === from && Math.abs(from.scrollTop - echo.top) < 1) return;
      const to = panes.current[side === "now" ? "after" : "now"];
      if (!to) return;
      const range = from.scrollHeight - from.clientHeight;
      const ratio = range > 0 ? from.scrollTop / range : 0;
      const next = Math.round(ratio * (to.scrollHeight - to.clientHeight));
      if (Math.abs(to.scrollTop - next) < 1) return;
      const previous = to.scrollTop;
      to.scrollTop = next;
      // A clamped scroll that didn't move fires no event, so there is no echo to wait for.
      if (to.scrollTop !== previous) driven.current = { pane: to, top: to.scrollTop };
    };
  }
  return { panes, onScroll };
}

/**
 * The whole note now beside what a suggested change makes it: Source compares line by line in one scroller, so both
 * sides always line up; Rendered shows both as the note page does, scrolling together. Narrow screens show one side
 * at a time.
 */
export function NoteDiffView({ open, onOpenChange, title, before, after, format, included = true, onIncludedChange, busy = false, initialMode = "source" }: NoteDiffViewProps) {
  const t = useTranslations("NoteDiff");
  const dialogs = useTranslations("Dialogs");
  const [mode, setMode] = useState<Mode>(initialMode);
  const [side, setSide] = useState<Side>("after");
  const diff = useMemo(() => diffLines(before, after), [before, after]);
  const { panes, onScroll } = useScrollSync();

  const heading = (which: Side) => (
    <p className={cn("px-3 py-2 text-xs font-medium text-text-secondary max-sm:hidden", which === "after" && "border-s border-border-control")}>{which === "now" ? t("now") : t("after")}</p>
  );

  const source = (
    <ScrollPanel className="min-h-0 flex-1" viewportClassName="overscroll-contain" contentClassName="py-2">
      <div role="group" aria-label={t("lines")} className="font-mono text-xs leading-5">
        {diff.rows.map((row, index) => {
          const hiddenRow = (side === "now" && row.kind === "added") || (side === "after" && row.kind === "removed");
          return (
            <div key={index} className={cn("grid grid-cols-1 sm:grid-cols-2", hiddenRow && "max-sm:hidden")}>
              <SourceCell cell={beforeCell(row)} side="now" hidden={side !== "now"} />
              <div className="contents [&>*]:sm:border-s [&>*]:sm:border-border-control">
                <SourceCell cell={afterCell(row)} side="after" hidden={side !== "after"} />
              </div>
            </div>
          );
        })}
        {!diff.rows.length ? <p className="px-4 py-2 font-sans text-sm text-text-secondary">{t("emptyAfter")}</p> : null}
      </div>
    </ScrollPanel>
  );

  const renderedPane = (which: Side) => {
    const text = which === "now" ? before : after;
    return (
      <div className={cn("flex min-h-0 flex-col", which === "after" && "sm:border-s sm:border-border-control", side !== which && "max-sm:hidden")}>
        <ScrollPanel className="min-h-0 flex-1" viewportClassName="overscroll-contain" contentClassName="px-4 py-3 sm:px-5"
          viewportRef={(element) => { panes.current[which] = element; }}
          viewportProps={{ onScroll: onScroll(which), "aria-label": which === "now" ? t("now") : t("after") }}>
          {text.trim()
            ? <NoteContent content={text} format={format} headingStart={3} />
            : <p className="text-sm text-text-secondary">{which === "now" ? t("emptyNow") : t("emptyAfter")}</p>}
        </ScrollPanel>
      </div>
    );
  };

  return (
    <Dialog.Root open={open} disablePointerDismissal={busy}
      onOpenChange={(next, details) => {
        if (!next && busy) { details.cancel(); return; }
        onOpenChange(next);
      }}>
      <Dialog.Portal>
        {/* Above the one-at-a-time review (z-[80]), which it opens from. */}
        <Dialog.Backdrop className="ui-backdrop fixed inset-0 z-[90]" />
        <Dialog.Viewport className="fixed inset-0 z-[90] grid place-items-center p-2 sm:p-4">
          <Dialog.Popup className="confirm-dialog-popup ui-popover flex h-[min(52rem,calc(100dvh-1rem))] w-full max-w-6xl flex-col overflow-hidden p-0 outline-none sm:h-[min(52rem,calc(100dvh-2rem))]">
            <div className="flex shrink-0 items-start gap-4 border-b border-border-control px-4 py-4 sm:px-5">
              <div className="min-w-0 flex-1">
                <Dialog.Title className="wrap-anywhere text-xl font-semibold text-text-primary">{t("title")}</Dialog.Title>
                <Dialog.Description className="mt-0.5 line-clamp-2 wrap-anywhere text-sm text-text-secondary">{t("description", { title: isolate(title) })}</Dialog.Description>
              </div>
              <Dialog.Close aria-label={dialogs("close")} disabled={busy} className={iconButtonClassName()}><CloseIcon /></Dialog.Close>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-border-control px-4 py-3 sm:px-5">
              <SegmentedControl label={t("view")} value={mode} onChange={setMode} className="w-full sm:w-48"
                choices={[{ value: "source", label: t("source") }, { value: "rendered", label: t("rendered") }]} />
              <SegmentedControl label={t("side")} value={side} onChange={setSide} className="w-full sm:hidden"
                choices={[{ value: "now", label: t("now") }, { value: "after", label: t("after") }]} />
              <p className="flex gap-3 text-sm font-medium tabular-nums">
                {diff.added || diff.removed ? <>
                  {diff.added ? <span className="text-text-diff-added">{t("added", { count: diff.added })}</span> : null}
                  {diff.removed ? <span className="text-text-diff-removed">{t("removed", { count: diff.removed })}</span> : null}
                </> : <span className="text-text-secondary">{t("noChanges")}</span>}
              </p>
            </div>
            <div className="grid shrink-0 grid-cols-2 border-b border-border-control bg-bg-control max-sm:hidden">
              {heading("now")}{heading("after")}
            </div>
            <div className={cn("flex min-h-0 flex-1 flex-col bg-bg-surface", !included && "opacity-(--opacity-disabled)")}>
              {mode === "source" ? source : (
                <div className="grid min-h-0 flex-1 grid-cols-1 sm:grid-cols-2">{renderedPane("now")}{renderedPane("after")}</div>
              )}
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-x-3 gap-y-2 border-t border-border-control px-4 py-3 sm:px-5">
              {!included ? <p role="status" className="me-auto text-sm text-text-secondary">{t("leftOut")}</p> : null}
              {onIncludedChange ? <Button disabled={busy} onClick={() => onIncludedChange(!included)}>{included ? t("leaveOut") : t("include")}</Button> : null}
              <Dialog.Close disabled={busy} render={<Button variant="primary">{t("done")}</Button>} />
            </div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** A Compare button that opens the note's compare view. */
export function NoteCompareButton({ size = "sm", ...props }: Omit<NoteDiffViewProps, "open" | "onOpenChange"> & { size?: "sm" | "md" }) {
  const t = useTranslations("NoteDiff");
  const [open, setOpen] = useState(false);
  return (
    <>
      <Tooltip content={t("compareTooltip")}>
        <Button size={size} aria-label={t("compareNote", { title: props.title })} aria-haspopup="dialog" onClick={() => setOpen(true)}>{t("compare")}</Button>
      </Tooltip>
      {open ? <NoteDiffView {...props} open onOpenChange={setOpen} /> : null}
    </>
  );
}
