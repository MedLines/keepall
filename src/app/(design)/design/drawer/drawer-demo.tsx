"use client";

import { buttonClassName, iconButtonClassName } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { CloseIcon } from "@/components/ui/icons";
import { RadioCard } from "@/components/ui/radio-card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useTranslations } from "@/i18n/use-translations";
import { InlineLayer } from "../inline-layer";

type Side = "left" | "right";

const noop = () => {};

/**
 * The bare Drawer parts as drawer.stories.tsx builds them: backdrop, viewport, popup and content, with the body
 * in a ScrollArea. With a container they portal into it and fill it instead of the window.
 */
function DrawerLayer({ side, container }: { side: Side; container?: HTMLElement }) {
  const t = useTranslations("SiteDesign");
  const fromRight = side === "right";
  const collections = [t("drawer.collectionOne"), t("drawer.collectionTwo"), t("drawer.collectionThree")];
  return (
    <Drawer.Portal container={container}>
      <Drawer.Backdrop className="ui-backdrop ui-drawer-backdrop fixed inset-0 z-[70]" />
      <Drawer.Viewport className={`fixed inset-0 z-[70] flex overflow-hidden ${fromRight ? "justify-end" : "justify-start"}`}>
        <Drawer.Popup
          data-side={side}
          initialFocus={container ? false : undefined}
          className={`ui-drawer-popup flex ${container ? "h-full w-[min(24rem,85%)]" : "h-dvh w-[min(24rem,100vw)]"} flex-col overflow-hidden border-border-control bg-bg-canvas text-text-primary shadow-menu outline-none ${fromRight ? "border-s" : "border-e"}`}
        >
          <Drawer.Content className="flex min-h-0 flex-1 flex-col">
            <div className="flex flex-col gap-2 p-6">
              <div className="flex items-start justify-between gap-4">
                <Drawer.Title className="text-xl font-semibold">{t("drawer.title")}</Drawer.Title>
                <Drawer.Close aria-label={t("componentGuide.close")} className={iconButtonClassName()}><CloseIcon /></Drawer.Close>
              </div>
              <Drawer.Description className="text-sm text-text-secondary">{t("drawer.description")}</Drawer.Description>
            </div>
            <ScrollArea className="min-h-0 flex-1" viewportClassName="scroll-fade overscroll-contain">
              <div className="flex flex-col gap-3 px-6 pb-6">
                <p className="text-sm text-text-primary">{t("drawer.bodyIntro")}</p>
                <fieldset className="flex flex-col gap-2">
                  <legend className="sr-only">{t("drawer.bodyIntro")}</legend>
                  {collections.map((name, index) => (
                    <RadioCard key={name} name={`drawer-${side}-${container ? "look" : "live"}`} defaultChecked={index === 0}>{name}</RadioCard>
                  ))}
                </fieldset>
              </div>
            </ScrollArea>
          </Drawer.Content>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  );
}

/**
 * A trigger that opens the real Drawer from a physical edge. The design site is left to right; in a
 * right-to-left layout the caller passes "left" for the panel that opens on the right in English. Every value
 * is invented.
 */
export function DrawerDemo({ side }: { side: Side }) {
  const t = useTranslations("SiteDesign");
  return (
    <Drawer.Root swipeDirection={side}>
      <Drawer.Trigger className={buttonClassName()}>{side === "right" ? t("drawer.openRight") : t("drawer.openLeft")}</Drawer.Trigger>
      <DrawerLayer side={side} />
    </Drawer.Root>
  );
}

/** The same Drawer held open in place (InlineLayer), not modal, filling the box instead of the window. */
export function DrawerOpenLook({ side }: { side: Side }) {
  return (
    <InlineLayer className="h-112 rounded-panel bg-bg-canvas">
      {(container) => (
        <Drawer.Root open onOpenChange={noop} modal={false} swipeDirection={side}>
          <DrawerLayer side={side} container={container} />
        </Drawer.Root>
      )}
    </InlineLayer>
  );
}
