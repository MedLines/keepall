import { Menu as BaseMenu } from "@base-ui/react/menu";
import { createContext, useCallback, useContext, useRef, type ComponentProps, type ReactNode, type Ref, type RefObject } from "react";
import { unscaledAnchor } from "@/lib/unscaled-anchor";
import { withBaseClass } from "./base-ui-class";

/** Every menu, context menu and select popup sits on the shared .ui-menu-popup surface. */
export const MENU_POPUP_CLASS = "ui-menu-popup ui-popover outline-none";
/** A hairline between groups of menu items. */
export const MENU_SEPARATOR_CLASS = "my-1 border-t border-border-edge";

/** The trigger of the nearest Menu.Root, so its Positioner can measure it without the press shrink. Submenus and
 * context menus reset it: they anchor to a menu item or the pointer, which Base UI resolves itself. */
const TriggerContext = createContext<RefObject<Element | null> | null>(null);

function Root(props: ComponentProps<typeof BaseMenu.Root>) {
  const triggerRef = useRef<Element>(null);
  return <TriggerContext value={triggerRef}><BaseMenu.Root {...props} /></TriggerContext>;
}

function SubmenuRoot(props: ComponentProps<typeof BaseMenu.SubmenuRoot>) {
  return <TriggerContext value={null}><BaseMenu.SubmenuRoot {...props} /></TriggerContext>;
}

/**
 * Clears the enclosing Menu.Root's trigger for a context menu inside it, whose Positioner anchors to the pointer.
 *
 * ContextMenu.Root already wraps itself in it; nothing else needs it.
 *
 * @import import { MenuTriggerScope } from "@/components/ui/primitives/menu";
 */
export function MenuTriggerScope({ children }: { children: ReactNode }) {
  return <TriggerContext value={null}>{children}</TriggerContext>;
}

function Trigger({ ref, ...props }: ComponentProps<typeof BaseMenu.Trigger>) {
  const triggerRef = useContext(TriggerContext);
  const setRef = useCallback((node: HTMLButtonElement | null) => {
    if (triggerRef) triggerRef.current = node;
    const cleanup = assignRef(ref, node);
    // A React 19 callback ref that returns a cleanup is not called again with null, so clear the trigger here.
    if (typeof cleanup !== "function") return undefined;
    return () => {
      cleanup();
      if (triggerRef?.current === node) triggerRef.current = null;
    };
  }, [triggerRef, ref]);
  return <BaseMenu.Trigger {...props} ref={setRef} />;
}

/** The menu's trigger is measured without its press shrink (scale 0.96), so the open menu does not drift with it. */
function Positioner({ anchor, ...props }: ComponentProps<typeof BaseMenu.Positioner>) {
  const triggerRef = useContext(TriggerContext);
  const unscaled = useCallback(() => unscaledAnchor(triggerRef?.current ?? null), [triggerRef]);
  return <BaseMenu.Positioner {...props} anchor={anchor !== undefined ? anchor : triggerRef ? unscaled : undefined} />;
}

function assignRef<T>(ref: Ref<T> | undefined, node: T | null) {
  if (typeof ref === "function") return ref(node);
  if (ref) ref.current = node;
}

function Popup({ className, ...props }: ComponentProps<typeof BaseMenu.Popup>) {
  return <BaseMenu.Popup {...props} className={withBaseClass(MENU_POPUP_CLASS, className)} />;
}

function Separator({ className, ...props }: ComponentProps<typeof BaseMenu.Separator>) {
  return <BaseMenu.Separator {...props} className={withBaseClass(MENU_SEPARATOR_CLASS, className)} />;
}

/**
 * Base UI's Menu for a list of actions opened from a trigger; Popup brings the shared menu surface and Separator the shared hairline.
 *
 * Compose Root, Trigger, Portal, Positioner and Popup; items take menuItemClassName(). Every other part is Base UI's own.
 *
 * @import import { Menu } from "@/components/ui/primitives/menu";
 */
export const Menu = { ...BaseMenu, Root, SubmenuRoot, Trigger, Positioner, Popup, Separator };
