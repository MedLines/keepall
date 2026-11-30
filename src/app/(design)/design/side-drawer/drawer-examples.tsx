"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SideDrawer } from "@/components/ui/side-drawer";
import { TextField } from "@/components/ui/text-field";
import { useTranslations } from "@/i18n/use-translations";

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
 * `description={false}` leaves the description out; `closeDisabled` shows the header while a save runs.
 */
export function DrawerDemo({ side = "right", description = true, closeDisabled = false, label }: { side?: "left" | "right"; description?: boolean; closeDisabled?: boolean; label?: string }) {
  const t = useTranslations("SiteDesign");
  const [open, setOpen] = useState(false);
  const right = side === "right";
  return <>
    <Button onClick={() => setOpen(true)}>{label ?? t(right ? "sideDrawer.openRight" : "sideDrawer.openLeft")}</Button>
    <SideDrawer open={open} side={side} onOpenChange={setOpen} closeDisabled={closeDisabled}
      title={t(right ? "sideDrawer.title" : "sideDrawer.leftTitle")}
      description={description ? t(right ? "sideDrawer.description" : "sideDrawer.leftDescription") : undefined}>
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
