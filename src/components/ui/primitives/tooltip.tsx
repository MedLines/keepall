"use client";

import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { useCallback, useId, useRef, type ComponentProps, type ReactElement, type ReactNode } from "react";
import { unscaledAnchor } from "@/lib/unscaled-anchor";
import { cn } from "@/lib/utils";

/** Shared tooltip surface: radius-control-sm, bg-surface, border-control, text-xs medium, shadow-menu. */
export const TOOLTIP_CLASS =
  "rounded-control-sm border border-border-control bg-bg-surface px-2.5 py-1.5 text-xs font-medium text-text-primary shadow-menu transition-opacity duration-(--motion-quick) data-starting-style:opacity-0 data-ending-style:opacity-0";

type PositionerProps = ComponentProps<typeof BaseTooltip.Positioner>;

export type TooltipContentProps = {
  id?: string;
  children: ReactNode;
  side?: PositionerProps["side"];
  align?: PositionerProps["align"];
  sideOffset?: number;
  collisionPadding?: PositionerProps["collisionPadding"];
  container?: ComponentProps<typeof BaseTooltip.Portal>["container"];
  /** Stacking layer. Tooltips sit at z-100; previews anchored inside menus use z-90. */
  layerClassName?: string;
  /** Extra classes merged onto the shared surface. */
  className?: string;
  /** Replace the shared surface entirely, for panel-style previews. */
  unstyled?: boolean;
  /** What the tooltip points at, when not its trigger as Base UI measures it. Tooltip passes the trigger without its press shrink. */
  anchor?: PositionerProps["anchor"];
};

/**
 * The tooltip surface alone, for triggers that already compose their own Base UI tooltip root (such as a Select).
 *
 * Portal, positioner and popup for a tooltip whose Root and Trigger are composed elsewhere (e.g. a Select trigger).
 *
 * @import import { TooltipContent } from "@/components/ui/primitives/tooltip";
 */
export function TooltipContent({ id, children, side = "bottom", align, sideOffset = 8, collisionPadding, container, layerClassName = "z-[100]", className, unstyled = false, anchor }: TooltipContentProps) {
  return <BaseTooltip.Portal container={container}>
    <BaseTooltip.Positioner anchor={anchor} side={side} align={align} sideOffset={sideOffset} collisionPadding={collisionPadding} className={layerClassName}>
      <BaseTooltip.Popup id={id} role="tooltip" className={unstyled ? className : cn(TOOLTIP_CLASS, className)}>{children}</BaseTooltip.Popup>
    </BaseTooltip.Positioner>
  </BaseTooltip.Portal>;
}

export type TooltipProps = Omit<TooltipContentProps, "id" | "children" | "anchor"> & {
  /** Tooltip text or content. */
  content: ReactNode;
  /** The trigger element; its props, ref and handlers are kept. */
  children: ReactElement;
  /** Open delay in ms. Toolbar controls use 350; folder and tag previews 100. */
  delay?: number;
  closeDelay?: number;
  disabled?: boolean;
  /** Link the trigger to the tooltip with aria-describedby. */
  describe?: boolean;
};

/**
 * Hover and focus hint for a control, usually an icon button; never use a native title attribute instead.
 *
 * A styled Base UI tooltip around any trigger element. Never use a native title attribute alongside it.
 *
 * @import import { Tooltip } from "@/components/ui/primitives/tooltip";
 */
export function Tooltip({ content, children, delay = 350, closeDelay, disabled, describe = true, ...contentProps }: TooltipProps) {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  // Pressing the trigger shrinks it to 0.96, and the tooltip fades out over that shrink; anchoring to the unscaled box
  // keeps it from drifting toward the trigger and back.
  const anchor = useCallback(() => unscaledAnchor(triggerRef.current), []);
  return <BaseTooltip.Root disabled={disabled}>
    <BaseTooltip.Trigger ref={triggerRef} render={children} delay={delay} closeDelay={closeDelay} aria-describedby={describe && !disabled ? id : undefined} />
    <TooltipContent id={id} anchor={anchor} {...contentProps}>{content}</TooltipContent>
  </BaseTooltip.Root>;
}

/**
 * Shares one open delay across a group of tooltips so moving between neighbouring controls doesn't wait again.
 *
 * @import import { TooltipProvider } from "@/components/ui/primitives/tooltip";
 */
export const TooltipProvider = BaseTooltip.Provider;

/**
 * Base UI's Tooltip parts, for a trigger that composes its own tooltip root (a Select trigger, a custom popup); prefer Tooltip and TooltipContent.
 *
 * @import import { TooltipPrimitive } from "@/components/ui/primitives/tooltip";
 */
export { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
