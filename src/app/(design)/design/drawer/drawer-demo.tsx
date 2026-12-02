"use client";

import { buttonClassName, iconButtonClassName } from "@/components/ui/primitives/button";
import { Drawer } from "@/components/ui/primitives/drawer";
import { CloseIcon } from "@/components/ui/primitives/icons";
import { useDesignTranslations } from "@/i18n/design";

/**
 * The bare Drawer parts as drawer.stories.tsx assembles them, from the right edge. The app never uses them bare:
 * every drawer it opens is a SideDrawer. Every value is invented.
 */
export function DrawerDemo() {
  const t = useDesignTranslations();
  return (
    <Drawer.Root swipeDirection="right">
      <Drawer.Trigger className={buttonClassName()}>{t("drawer.open")}</Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop className="ui-backdrop ui-drawer-backdrop fixed inset-0 z-[70]" />
        <Drawer.Viewport className="fixed inset-0 z-[70] flex justify-end overflow-hidden">
          <Drawer.Popup data-side="right" className="ui-drawer-popup flex h-dvh w-[min(30rem,100vw)] flex-col overflow-hidden border-s border-border-control bg-bg-canvas text-text-primary shadow-menu outline-none">
            <Drawer.Content className="flex min-h-0 flex-1 flex-col gap-4 p-6">
              <div className="flex items-start justify-between gap-4">
                <Drawer.Title className="text-xl font-semibold">{t("drawer.title")}</Drawer.Title>
                <Drawer.Close aria-label={t("componentGuide.close")} className={iconButtonClassName()}><CloseIcon /></Drawer.Close>
              </div>
              <Drawer.Description className="text-sm text-text-secondary">{t("drawer.description")}</Drawer.Description>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
