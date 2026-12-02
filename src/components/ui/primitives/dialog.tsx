"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { createContext, useContext, type ComponentProps, type KeyboardEvent, type KeyboardEventHandler, type ReactNode } from "react";

export type { DialogRootChangeEventDetails } from "@base-ui/react/dialog";

const TABBABLE_SELECTOR = [
  "a[href]", "area[href]", "button", "input", "select", "textarea", "iframe", "summary",
  "audio[controls]", "video[controls]", "[contenteditable]:not([contenteditable=false])", "[tabindex]",
].join(", ");

const TrapsFocus = createContext(false);

function tabbables(container: HTMLElement): HTMLElement[] {
  const found = Array.from(container.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR)).filter((element) =>
    element.tabIndex >= 0 && !element.matches(":disabled") && !element.closest("[inert]")
    && !(element instanceof HTMLInputElement && element.type === "hidden")
    && (element.checkVisibility?.({ visibilityProperty: true }) ?? true));
  // The browser stops once in a native radio group: on the checked radio, or the first one when none is.
  return found.filter((element) => {
    if (!(element instanceof HTMLInputElement) || element.type !== "radio" || !element.name) return true;
    const group = found.filter((other): other is HTMLInputElement =>
      other instanceof HTMLInputElement && other.type === "radio" && other.name === element.name);
    return element === (group.find((radio) => radio.checked) ?? group[0]);
  });
}

/**
 * Wraps Tab from the last tabbable to the first, and Shift+Tab from the first to the last, before the browser
 * moves focus. Base UI's focus guards refocus the popup one frame late, and the page outside is not inert, so a
 * second Tab within that frame would otherwise leave the dialog. Popups get it through useTabTrap; the item route
 * viewer, the one modal built without Dialog, calls it from its own onKeyDown. Used inside `src/components/ui` and
 * by that viewer only.
 */
export function wrapTab(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) return;
  // A nested dialog or menu portalled out of this popup still bubbles here; it keeps its own focus.
  if (!(event.target instanceof Node) || !event.currentTarget.contains(event.target)) return;
  const stops = tabbables(event.currentTarget);
  const active = document.activeElement;
  if (stops.length === 0 || !active) return;
  const remaining = event.shiftKey
    ? stops.some((stop) => stop !== active && Boolean(stop.compareDocumentPosition(active) & Node.DOCUMENT_POSITION_FOLLOWING))
    : stops.some((stop) => Boolean(active.compareDocumentPosition(stop) & Node.DOCUMENT_POSITION_FOLLOWING));
  if (remaining) return;
  event.preventDefault();
  (event.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
}

/**
 * Tells the popups below whether to keep Tab inside: true unless the root is `modal={false}`. Dialog and Drawer wrap
 * their Root in it; used inside `src/components/ui` only.
 */
export function TabTrapScope({ modal, children }: { modal: boolean | "trap-focus" | undefined; children: ReactNode }) {
  return <TrapsFocus.Provider value={modal !== false}>{children}</TrapsFocus.Provider>;
}

/**
 * A popup's onKeyDown that runs the caller's handler, then, inside a trapping TabTrapScope, wraps Tab and Shift+Tab
 * at the ends. Dialog.Popup and Drawer.Popup use it; used inside `src/components/ui` only.
 */
export function useTabTrap(onKeyDown: KeyboardEventHandler<HTMLElement> | undefined): KeyboardEventHandler<HTMLElement> {
  const trapsFocus = useContext(TrapsFocus);
  return (event) => {
    onKeyDown?.(event);
    if (trapsFocus && !event.defaultPrevented) wrapTab(event);
  };
}

function Root(props: ComponentProps<typeof BaseDialog.Root>) {
  return <TabTrapScope modal={props.modal}><BaseDialog.Root {...props} /></TabTrapScope>;
}

function Popup({ onKeyDown, ...props }: ComponentProps<typeof BaseDialog.Popup>) {
  return <BaseDialog.Popup {...props} onKeyDown={useTabTrap(onKeyDown)} />;
}

/**
 * Base UI's Dialog, for a modal surface no higher-level dialog fits; prefer ModalDialog for forms and ConfirmDialog for destructive questions.
 *
 * Compose Root, Portal, Backdrop, Viewport and Popup; overlays sit at z-[80] (z-[90] above another dialog). Popup keeps Tab inside a modal dialog synchronously, so fast key presses never reach the page behind it.
 *
 * @import import { Dialog } from "@/components/ui/primitives/dialog";
 */
export const Dialog = { ...BaseDialog, Root, Popup };
