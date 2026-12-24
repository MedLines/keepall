"use client";

import { sideDrawerHeaderStyles } from "./side-drawer-styles";
import type { ComponentProps, ReactNode } from "react";
import {
  Drawer,
  type DrawerRootChangeEventDetails,
} from "@/components/ui/primitives/drawer";
import { CloseIcon } from "@/components/ui/primitives/icons";
import { useTranslations } from "@/i18n/use-translations";

type SideDrawerProps = {
  open: boolean;
  onOpenChange: (
    open: boolean,
    eventDetails: DrawerRootChangeEventDetails,
  ) => void;
  side?: "left" | "right";
  title: string;
  description?: string;
  widthClassName?: string;
  closeDisabled?: boolean;
  initialFocus?: ComponentProps<typeof Drawer.Popup>["initialFocus"];
  /**
   * Draw the drawer inside this element instead of the document body, and not modal, so the page around it stays
   * usable: for a drawer laid into a page, such as the design site's open looks. Left out, the drawer portals to
   * the body and is modal. In a container the drawer takes the container's height and width at most, not the window's.
   */
  container?: ComponentProps<typeof Drawer.Portal>["container"];
  children: ReactNode;
};

/**
 * Panel that slides in from the left or right edge, with a title header and close button, for capture and organizing flows.
 *
 * @import import { SideDrawer } from "@/components/ui/composed/side-drawer";
 */
export function SideDrawer({
  open,
  onOpenChange,
  side = "right",
  title,
  description,
  widthClassName = "w-[min(30rem,100vw)]",
  closeDisabled = false,
  initialFocus,
  container,
  children,
}: SideDrawerProps) {
  const t = useTranslations("Dialogs");
  const fromRight = side === "right";

  return (
    <Drawer.Root
      open={open}
      onOpenChange={onOpenChange}
      swipeDirection={side}
      {...(container ? { modal: false } : {})}
    >
      <Drawer.Portal container={container}>
        <Drawer.Backdrop className="ui-backdrop ui-drawer-backdrop fixed inset-0 z-[70]" />
        <Drawer.Viewport
          // Clip, not hidden: focusing or typing in a field while the drawer slides in would scroll a hidden frame to it.
          className={`fixed inset-0 z-[70] flex overflow-clip ${
            // `side` is physical, but flex alignment follows the direction: end is the left in right to left.
            fromRight ? "justify-end rtl:justify-start" : "justify-start rtl:justify-end"
          }`}
        >
          <Drawer.Popup
            initialFocus={initialFocus}
            data-side={side}
            className={`ui-drawer-popup flex ${container ? "h-full max-w-full" : "h-dvh"} ${widthClassName} flex-col overflow-hidden border-border-control bg-bg-canvas text-text-primary shadow-menu outline-none ${
              fromRight
                // eslint-disable-next-line rtl/no-physical-direction -- `side` is physical: callers pass "left" in right-to-left layouts.
                ? "border-l"
                // eslint-disable-next-line rtl/no-physical-direction -- `side` is physical, as above.
                : "border-r"
            }`}
          >
            <Drawer.Content className="flex min-h-0 flex-1 flex-col">
              <div data-drawer-header className={sideDrawerHeaderStyles["header"]}>
                <div className={sideDrawerHeaderStyles["heading"]}>
                  <Drawer.Title className={sideDrawerHeaderStyles["title"]}>
                    {title}
                  </Drawer.Title>
                  {description ? (
                    <Drawer.Description className={sideDrawerHeaderStyles["description"]}>
                      {description}
                    </Drawer.Description>
                  ) : null}
                </div>
                <Drawer.Close
                  aria-label={t("closeDrawer")}
                  disabled={closeDisabled}
                  className={sideDrawerHeaderStyles["close"]}
                >
                  <CloseIcon />
                </Drawer.Close>
              </div>
              {children}
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
