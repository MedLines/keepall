"use client";

import { useState, type ReactNode } from "react";
import { DialogContainerContext } from "@/components/ui/modal-dialog";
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

/**
 * For a positioner inside an InlineLayer: keep the side and alignment the example asks for, wherever the box
 * sits in the window, instead of flipping away from the window's edge.
 */
export const IN_PLACE = { side: "none", align: "none", fallbackAxisSide: "none" } as const;
