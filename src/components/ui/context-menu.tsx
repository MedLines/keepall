import { ContextMenu as BaseContextMenu } from "@base-ui/react/context-menu";
import { Menu } from "./menu";

/**
 * Base UI's ContextMenu for actions opened by right-click or long press; Popup and Separator are the Menu wrapper's, with the shared menu surface.
 *
 * Compose Root, Trigger, Portal, Positioner and Popup; items take menuItemClassName().
 *
 * @import import { ContextMenu } from "@/components/ui/context-menu";
 */
export const ContextMenu = { ...BaseContextMenu, Popup: Menu.Popup, Separator: Menu.Separator };
