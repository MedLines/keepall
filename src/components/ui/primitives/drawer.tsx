"use client";

import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import type { ComponentProps } from "react";
import { TabTrapScope, useTabTrap } from "./dialog";

export type { DrawerRootChangeEventDetails } from "@base-ui/react/drawer";

function Root(props: ComponentProps<typeof BaseDrawer.Root>) {
  return <TabTrapScope modal={props.modal}><BaseDrawer.Root {...props} /></TabTrapScope>;
}

function Popup({ onKeyDown, ...props }: ComponentProps<typeof BaseDrawer.Popup>) {
  return <BaseDrawer.Popup {...props} onKeyDown={useTabTrap(onKeyDown)} />;
}

/**
 * Base UI's Drawer, the swipeable edge panel under SideDrawer; prefer SideDrawer, which adds the header and close button.
 *
 * Popup keeps Tab inside a modal drawer synchronously, as Dialog's does; a drawer with `modal={false}` (SideDrawer
 * given a `container`) leaves Tab alone.
 *
 * @import import { Drawer } from "@/components/ui/primitives/drawer";
 */
export const Drawer = { ...BaseDrawer, Root, Popup };
