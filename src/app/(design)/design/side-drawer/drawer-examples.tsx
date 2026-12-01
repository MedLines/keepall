"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SideDrawer } from "@/components/ui/side-drawer";
import { TextField } from "@/components/ui/text-field";
import { useTranslations } from "@/i18n/use-translations";
import { InlineLayer } from "../inline-layer";

function DrawerFields() {
  const t = useTranslations("SiteDesign");
  return <>
    <TextField label={t("sideDrawer.linkLabel")} defaultValue={t("sideDrawer.linkValue")} />
    <TextField label={t("sideDrawer.titleLabel")} defaultValue={t("sideDrawer.titleValue")} />
    <TextField label={t("sideDrawer.collectionLabel")} defaultValue={t("sideDrawer.collectionValue")} />
  </>;
}

/**
 * A button that opens the real SideDrawer from one edge, with a scrolling body and an action footer.
 */
export function DrawerDemo({ side = "right" }: { side?: "left" | "right" }) {
  const t = useTranslations("SiteDesign");
  const [open, setOpen] = useState(false);
  const right = side === "right";
  return <>
    <Button onClick={() => setOpen(true)}>{t(right ? "sideDrawer.openRight" : "sideDrawer.openLeft")}</Button>
    <SideDrawer open={open} side={side} onOpenChange={setOpen}
      title={t(right ? "sideDrawer.title" : "sideDrawer.leftTitle")}
      description={t(right ? "sideDrawer.description" : "sideDrawer.leftDescription")}>
      <ScrollArea className="min-h-0 flex-1" viewportClassName="scroll-fade overscroll-contain">
        <div className="flex flex-col gap-5 px-7 pb-6"><DrawerFields /></div>
      </ScrollArea>
      <div className="flex shrink-0 justify-end gap-2 border-t border-border-control px-7 py-4">
        <Button size="lg" onClick={() => setOpen(false)}>{t("sideDrawer.cancel")}</Button>
        <Button size="lg" variant="primary" onClick={() => setOpen(false)}>{t("sideDrawer.save")}</Button>
      </div>
    </SideDrawer>
  </>;
}

const keepOpen = () => {};

/**
 * The real SideDrawer held open in place: portalled into an InlineLayer, not modal, inert. Its popup keeps the
 * window's height (h-dvh), so the box shows the top of it: the header, and the fields when `body` is on.
 */
export function DrawerHeldOpen({ description = true, closeDisabled = false, body = true, className = "h-120" }: { description?: boolean; closeDisabled?: boolean; body?: boolean; className?: string }) {
  const t = useTranslations("SiteDesign");
  return (
    <InlineLayer className={`rounded-panel border border-border-control bg-bg-shell ${className}`}>
      {(container) => (
        <SideDrawer open onOpenChange={keepOpen} container={container} closeDisabled={closeDisabled} widthClassName="w-full max-w-120"
          title={t("sideDrawer.title")} description={description ? t("sideDrawer.description") : undefined}>
          {body ? (
            <ScrollArea className="min-h-0 flex-1" viewportClassName="scroll-fade overscroll-contain">
              <div className="flex flex-col gap-5 px-7 pb-6"><DrawerFields /></div>
            </ScrollArea>
          ) : null}
        </SideDrawer>
      )}
    </InlineLayer>
  );
}
