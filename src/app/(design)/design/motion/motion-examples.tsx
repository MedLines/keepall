"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { TextDocumentLoading } from "@/app/document-loading-content";
import { UndoNotice } from "@/app/undo-notice";
import { Button, buttonClassName } from "@/components/ui/button";
import { CopyIcon, DeleteIcon, EditIcon, GridIcon, ListIcon, LogoIcon, PinIcon } from "@/components/ui/icons";
import { Menu } from "@/components/ui/menu";
import { menuItemClassName } from "@/components/ui/menu-item";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SideDrawer } from "@/components/ui/side-drawer";
import { TextField } from "@/components/ui/text-field";
import { DesignLink } from "../design-link";

/** The invented content the examples show, from the SiteDesign catalogue. */
export type MotionExampleText = Record<
  | "openMenu" | "menuLabel" | "edit" | "pin" | "copyLink" | "moveToTrash"
  | "showNotice" | "noticeMessage" | "undoLabel"
  | "openDialog" | "dialogTitle" | "dialogDescription" | "nameLabel" | "nameValue" | "cancel" | "save"
  | "openDrawer" | "drawerTitle" | "drawerDescription" | "drawerBody"
  | "press" | "layout" | "grid" | "list" | "logoHint",
  string
>;

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const subscribeReducedMotion = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** Whether the system asks for reduced motion, following a change live. */
function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribeReducedMotion, () => window.matchMedia(REDUCED_MOTION).matches, () => false);
}

/** The fast tier on what it drives: the real Menu, which opens and closes on --motion-fast-enter/exit. */
export function MenuExample({ text }: { text: MotionExampleText }) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className={buttonClassName({ size: "sm" })}>{text.openMenu}</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="center" sideOffset={4} collisionPadding={8} className="z-[60]">
          <Menu.Popup aria-label={text.menuLabel} className="w-56">
            <Menu.Item className={menuItemClassName()}><EditIcon />{text.edit}</Menu.Item>
            <Menu.Item className={menuItemClassName()}><PinIcon />{text.pin}</Menu.Item>
            <Menu.Item className={menuItemClassName()}><CopyIcon />{text.copyLink}</Menu.Item>
            <Menu.Separator />
            <Menu.Item className={menuItemClassName({ tone: "danger" })}><DeleteIcon />{text.moveToTrash}</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

/** The moderate tier: the real UndoNotice, which enters on --motion-moderate-enter, in a slot like the top bar's action slot. */
export function NoticeExample({ text }: { text: MotionExampleText }) {
  const [shown, setShown] = useState(false);
  // As in the library top bar, the notice takes over the action's place rather than sitting beside it.
  return (
    <div className="flex min-h-11 items-center justify-center">
      {shown
        ? <UndoNotice message={text.noticeMessage} undoLabel={text.undoLabel} busy={false} onUndo={() => setShown(false)} onDismiss={() => setShown(false)} />
        : <Button size="sm" onClick={() => setShown(true)}>{text.showNotice}</Button>}
    </div>
  );
}

/** The slow tier: the real ModalDialog and SideDrawer, which open on --motion-slow-enter over a moderate backdrop. */
export function DialogDrawerExample({ text }: { text: MotionExampleText }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [name, setName] = useState(text.nameValue);
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Button size="sm" onClick={() => setDialogOpen(true)}>{text.openDialog}</Button>
      <Button size="sm" onClick={() => setDrawerOpen(true)}>{text.openDrawer}</Button>
      <ModalDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={text.dialogTitle}
        description={text.dialogDescription}
        onSubmit={() => setDialogOpen(false)}
        footer={<>
          <Button size="lg" onClick={() => setDialogOpen(false)}>{text.cancel}</Button>
          <Button type="submit" variant="primary" size="lg">{text.save}</Button>
        </>}
      >
        <TextField label={text.nameLabel} value={name} onChange={(event) => setName(event.target.value)} />
      </ModalDialog>
      <SideDrawer open={drawerOpen} onOpenChange={(next) => setDrawerOpen(next)} side="right" title={text.drawerTitle} description={text.drawerDescription}>
        <p className="p-6 text-sm leading-relaxed text-text-secondary">{text.drawerBody}</p>
      </SideDrawer>
    </div>
  );
}

/** The quick timing on its control: a real Button, whose press scale runs on --motion-quick. */
export function PressExample({ text }: { text: MotionExampleText }) {
  return <Button>{text.press}</Button>;
}

/** The glide timing: the real SegmentedControl, whose thumb slides on --motion-glide. */
export function SegmentedExample({ text }: { text: MotionExampleText }) {
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  return (
    <SegmentedControl
      variant="icon"
      label={text.layout}
      value={layout}
      onChange={setLayout}
      choices={[
        { value: "grid", ariaLabel: text.grid, icon: <GridIcon />, tooltip: text.grid },
        { value: "list", ariaLabel: text.list, icon: <ListIcon />, tooltip: text.list },
      ]}
    />
  );
}

/** The flourish timing: the real logo link, whose layers part on hover or focus over --motion-flourish. */
export function LogoExample({ text, homeLabel }: { text: MotionExampleText; homeLabel: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <DesignLink slug="" aria-label={homeLabel} className="keepall-logo-link rounded-control-md p-2">
        <LogoIcon className="size-14" />
      </DesignLink>
      <p className="text-xs text-text-secondary">{text.logoHint}</p>
    </div>
  );
}

/** The ruler's span, in ms, and its ticks. */
const RULER_MS = 300;
const TICKS = [0, 100, 200, 300];

/** A thin 0–300 ms scale with a timing's length marked on it. */
export function Ruler({ ms }: { ms: number }) {
  return (
    <div aria-hidden="true" className="w-full max-w-64">
      <div className="relative h-1.5 border-b border-border-edge">
        {/* Inline style: a runtime value, this timing's share of the ruler. Custom properties pass shadcn/no-inline-styles outright. */}
        <span className="absolute bottom-0 start-0 h-0.5 w-(--mark) rounded-control-xs bg-text-secondary" style={{ "--mark": `${Math.min(ms / RULER_MS, 1) * 100}%` } as CSSProperties} />
      </div>
      <div className="mt-1 flex justify-between font-mono text-2xs text-text-secondary">
        {TICKS.map((tick) => <span key={tick}>{tick}</span>)}
      </div>
    </div>
  );
}

/**
 * --delay-placeholder, live: Play mounts the app's real reading placeholder (TextDocumentLoading), which
 * waits out the delay before it fades in, as it does while a document loads. Again clears it.
 */
export function PlaceholderDelayExample({ playLabel }: { playLabel: string }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="flex w-full flex-col items-center gap-3">
      {/* The placeholder is a status region in the app; here it is a specimen, so it stays out of the accessibility tree. */}
      <div aria-hidden="true" inert className="h-32 w-full overflow-hidden rounded-control-xl border border-border-control bg-bg-surface">
        {shown ? <TextDocumentLoading compact /> : null}
      </div>
      <Button size="sm" onClick={() => setShown((value) => !value)}>{playLabel}</Button>
    </div>
  );
}

/** Progress at time `t` (0–1) on cubic-bezier(x1, y1, x2, y2), solved for x by bisection. */
function bezierProgress([x1, y1, x2, y2]: readonly number[], t: number): number {
  const at = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s ** 2 * (1 - s) + s ** 3;
  let low = 0;
  let high = 1;
  for (let step = 0; step < 24; step++) {
    const mid = (low + high) / 2;
    if (at(x1, x2, mid) < t) low = mid;
    else high = mid;
  }
  return at(y1, y2, (low + high) / 2);
}

/** A CSS time in ms. The CSS minifier rewrites 180ms as .18s, so both units are read. */
function cssTimeMs(value: string): number {
  const amount = parseFloat(value);
  if (!Number.isFinite(amount)) return 0;
  return /ms\s*$/.test(value) ? amount : amount * 1000;
}

/**
 * An easing token, live: Play replays the curve from its start each time. A dot runs along the plot (x is
 * time, y the transition's progress) while a real SegmentedControl switches and its thumb slides with this
 * easing over --motion-glide, the same time base. With reduced motion on, the dot and the thumb jump to the end.
 */
export function EasingExample({ points, text, labels }: { points: [number, number, number, number]; text: MotionExampleText; labels: { play: string; replay: string; time: string; progress: string } }) {
  const reduce = usePrefersReducedMotion();
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [progress, setProgress] = useState(0);
  const [played, setPlayed] = useState(false);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function play() {
    setPlayed(true);
    setLayout((value) => (value === "grid" ? "list" : "grid"));
    cancelAnimationFrame(frame.current);
    const duration = cssTimeMs(getComputedStyle(document.documentElement).getPropertyValue("--motion-glide"));
    if (reduce || !duration) {
      setProgress(1);
      return;
    }
    // Back to the start without animating, then the whole curve again.
    setProgress(0);
    let start = 0;
    const tick = (now: number) => {
      if (!start) start = now;
      const t = Math.min((now - start) / duration, 1);
      setProgress(t);
      if (t < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }

  const [x1, y1, x2, y2] = points;
  const at = (x: number, y: number) => `${x * 100} ${100 - y * 100}`;
  const dotY = bezierProgress(points, progress);
  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div aria-hidden="true" className="grid grid-cols-[auto_1fr] grid-rows-[1fr_auto] items-end gap-x-2 gap-y-1">
        <span className="row-span-1 self-start text-xs text-text-secondary [writing-mode:vertical-rl] rotate-180">{labels.progress}</span>
        <svg viewBox="-6 -6 112 112" className="size-48 overflow-visible">
          <path d="M0 100 H100 M0 100 V0" className="fill-none stroke-border-edge" strokeWidth="1" />
          <path d={`M${at(0, 0)} L${at(x1, y1)} M${at(1, 1)} L${at(x2, y2)}`} className="fill-none stroke-border-edge" strokeWidth="1" strokeDasharray="3 3" />
          <path d={`M${at(0, 0)} C${at(x1, y1)} ${at(x2, y2)} ${at(1, 1)}`} className="fill-none stroke-text-secondary" strokeWidth="2" strokeLinecap="round" />
          <circle data-easing-dot="" cx={progress * 100} cy={100 - dotY * 100} r="4" className="fill-action-primary" />
        </svg>
        <span />
        <span className="justify-self-end text-xs text-text-secondary">{labels.time}</span>
      </div>
      <SegmentedControl
        variant="icon"
        label={text.layout}
        value={layout}
        onChange={setLayout}
        choices={[
          { value: "grid", ariaLabel: text.grid, icon: <GridIcon />, tooltip: text.grid },
          { value: "list", ariaLabel: text.list, icon: <ListIcon />, tooltip: text.list },
        ]}
      />
      <Button size="sm" onClick={play}>{played ? labels.replay : labels.play}</Button>
    </div>
  );
}
