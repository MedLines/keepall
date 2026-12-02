"use client";

import { ContextMenu } from "@/components/ui/primitives/context-menu";
import { Menu } from "@/components/ui/primitives/menu";
import { useRef, useState, type ComponentProps, type ReactElement, type ReactNode, type RefObject } from "react";
import { heldPositionerProps } from "@/lib/held-in-place";
import { useMoreBelow } from "@/hooks/use-more-below";

/**
 * Action menu for one row or card, opened from its More button or by right-click, with the same actions both ways.
 *
 * Both opening methods use the same actions, with independent Base UI triggers.
 *
 * @import import { RowActionMenu } from "@/components/ui/composed/row-action-menu";
 */
export function RowActionMenu({ children, trigger, menu, label, disabled, triggerRef, onOpen, finalFocus, open, portalContainer }: {
  children: (trigger: ReactNode) => ReactElement;
  trigger: ReactElement | null;
  menu: () => ReactNode;
  label: string;
  disabled?: boolean;
  triggerRef: RefObject<HTMLButtonElement | null>;
  onOpen?: () => void;
  finalFocus?: ComponentProps<typeof Menu.Popup>["finalFocus"];
  /** Holds the button's menu open in place and draws it into `portalContainer`, for the design site. Left out, the trigger opens it. */
  open?: boolean;
  portalContainer?: HTMLElement | null;
}) {
  const [contextOpen, setContextOpen] = useState(false);
  const [buttonOpen, setButtonOpen] = useState(false);
  const restoreContextFocus = useRef(true);
  const restoreButtonFocus = useRef(true);
  const moreBelow = useMoreBelow();
  const popup = (align: "start" | "end", restoreFocus: RefObject<boolean>) => (
    <Menu.Portal container={portalContainer}>
      <Menu.Positioner align={align} sideOffset={4} collisionPadding={8} positionMethod="fixed" {...heldPositionerProps(open)} className={`z-[60] ${open === undefined ? "data-[anchor-hidden]:invisible" : ""}`}>
        <Menu.Popup
          aria-label={label}
          className={`row-action-popup flex ${open === undefined ? "max-h-(--available-height)" : ""} w-56 max-w-[calc(100vw-1rem)] flex-col overflow-hidden cursor-default`}
          finalFocus={(interaction) => {
            if (!restoreFocus.current) return false;
            if (typeof finalFocus === "function") return finalFocus(interaction);
            if (typeof finalFocus === "boolean") return finalFocus;
            return (finalFocus ?? triggerRef).current;
          }}
        >
          {/* A native scroller keeps the menuitems owned by role="menu"; ScrollArea's focusable viewport would sit between them.
              Its bar is hidden and scroll-fade shows there is more. */}
          <div ref={moreBelow} className="row-action-scroll ui-scrollbar-hidden scroll-fade flex min-h-0 flex-col overflow-y-auto overscroll-contain">
            <RowMenuContent renderMenu={menu} />
          </div>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  );

  return (
    // oxlint-disable-next-line design-system/complete-composition -- popup() renders the Portal, Positioner and Popup for both menus.
    <ContextMenu.Root disabled={disabled} open={contextOpen} onOpenChange={(open, details) => {
      restoreContextFocus.current = !["outside-press", "focus-out", "sibling-open"].includes(details.reason);
      if (open) { restoreButtonFocus.current = false; setButtonOpen(false); onOpen?.(); }
      setContextOpen(open);
    }}>
      <ContextMenu.Trigger render={children(trigger ? (
        <Menu.Root modal={false} disabled={disabled} open={open ?? buttonOpen} onOpenChange={(next, details) => {
          if (open !== undefined) return;
          restoreButtonFocus.current = !["outside-press", "focus-out", "sibling-open"].includes(details.reason);
          if (next) { restoreContextFocus.current = false; setContextOpen(false); onOpen?.(); }
          setButtonOpen(next);
        }}>
          <Menu.Trigger ref={triggerRef} render={trigger} />
          {popup("end", restoreButtonFocus)}
        </Menu.Root>
      ) : null)} />
      {popup("start", restoreContextFocus)}
    </ContextMenu.Root>
  );
}

function RowMenuContent({ renderMenu }: { renderMenu: () => ReactNode }) {
  return renderMenu();
}
