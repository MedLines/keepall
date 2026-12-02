"use client";

import { useEffect, useState, type ReactNode } from "react";
import { DialogContainerContext } from "@/components/ui/composed/modal-dialog";
import { cn } from "@/lib/utils";

/**
 * A box that hosts a real overlay open in place, for a design page's "open look". The overlay's Portal takes
 * the box's top layer as its container; transform-gpu makes the box the containing block for the layer's
 * fixed parts (backdrop, viewport), and isolate keeps their z-index inside it. The overlay root must not be
 * modal, so the rest of the page stays usable. Everything is inert: out of the focus order (Base UI's focus
 * guards included) and the accessibility tree; the live example beside it is the one to use.
 *
 * `measuredTrigger` leaves the children outside the inert wrapper, for an icon-and-text trigger the button spec
 * (e2e/button-spec.spec.ts) has to hit-test, which an inert button can't be. The box is still aria-hidden;
 * the caller gives the trigger tabIndex={-1} and wraps the Portal in an inert element itself.
 */
export function InlineLayer({ className, measuredTrigger = false, children }: {
  className?: string;
  measuredTrigger?: boolean;
  children: (container: HTMLElement) => ReactNode;
}) {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  // An app composite rendered here (its ModalDialog or ConfirmDialog inside) draws its dialog in the box too.
  const content = container ? <DialogContainerContext value={container}>{children(container)}</DialogContainerContext> : null;
  return (
    <div aria-hidden="true" className={cn("relative isolate w-full transform-gpu overflow-hidden", className)}>
      {measuredTrigger ? content : <div inert className="contents">{content}</div>}
      {/* Pointer events pass through to the trigger below, which the button spec hit-tests. */}
      <div ref={setContainer} inert className="pointer-events-none absolute inset-0" />
    </div>
  );
}

/** For a positioner inside an InlineLayer: the app parts' HELD_IN_PLACE, so the example keeps its side. */
export { HELD_IN_PLACE as IN_PLACE } from "@/lib/held-in-place";

/**
 * Whether an element has been wholly on screen once, for a held-open Select: opening scrolls its chosen item into
 * view, which would scroll the page to a box below the fold, so it opens once its box is in view.
 */
export function useOnScreen(): [(element: HTMLElement | null) => void, boolean] {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    if (!element || onScreen) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry?.isIntersecting) setOnScreen(true); }, { threshold: 1 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, onScreen]);
  return [setElement, onScreen];
}
