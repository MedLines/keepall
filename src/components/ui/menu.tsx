import { Menu as BaseMenu } from "@base-ui/react/menu";
import type { ComponentProps } from "react";
import { withBaseClass } from "./base-ui-class";

/** Every menu, context menu and select popup sits on the shared .ui-menu-popup surface. */
export const MENU_POPUP_CLASS = "ui-menu-popup ui-popover outline-none";
/** A hairline between groups of menu items. */
export const MENU_SEPARATOR_CLASS = "my-1 border-t border-border-edge";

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
 * @import import { Menu } from "@/components/ui/menu";
 */
export const Menu = { ...BaseMenu, Popup, Separator };
