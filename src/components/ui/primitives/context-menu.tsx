import { ContextMenu as BaseContextMenu } from "@base-ui/react/context-menu";
import type { ComponentProps } from "react";
import { Menu, MenuTriggerScope } from "./menu";

function Root(props: ComponentProps<typeof BaseContextMenu.Root>) {
  return <MenuTriggerScope><BaseContextMenu.Root {...props} /></MenuTriggerScope>;
}

/**
 * Base UI's ContextMenu for actions opened by right-click or long press; Popup and Separator are the Menu wrapper's, with the shared menu surface.
 *
 * Compose Root, Trigger, Portal, Positioner and Popup; items take menuItemClassName().
 *
 * @import import { ContextMenu } from "@/components/ui/primitives/context-menu";
 */
export const ContextMenu = { ...BaseContextMenu, Root, Popup: Menu.Popup, Separator: Menu.Separator };
