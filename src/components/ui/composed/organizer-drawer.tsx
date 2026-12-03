"use client";

import { ScrollArea } from "@/components/ui/primitives/scroll-area";
import type { ComponentProps, ReactNode } from "react";
import { SideDrawer } from "@/components/ui/composed/side-drawer";
import { useTranslations } from "@/i18n/use-translations";
import { Button } from "@/components/ui/primitives/button";

/**
 * SideDrawer for organizing items: a scrolling body, an optional error line and a full-width Done footer that stays put while busy.
 *
 * @import import { OrganizerDrawer } from "@/components/ui/composed/organizer-drawer";
 */
export function OrganizerDrawer({
  open, onOpenChange, side, title, description, disabled, error, container, children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side?: "left" | "right";
  title: string;
  description: string;
  disabled: boolean;
  children: ReactNode;
  error?: string | null;
  /** Draw the drawer inside this element, not modal (SideDrawer's container), as the design site does. */
  container?: ComponentProps<typeof SideDrawer>["container"];
}) {
  const t = useTranslations("Organizer");
  return (
    <SideDrawer
      open={open} side={side} title={title} description={description}
      closeDisabled={disabled}
      container={container}
      onOpenChange={(nextOpen, details) => {
        if (!nextOpen && disabled) { details.cancel(); return; }
        onOpenChange(nextOpen);
      }}
    >
      <ScrollArea className="min-h-0 flex-1" viewportClassName="scroll-fade overscroll-contain">
        <div className="flex flex-col gap-8 px-5 py-5">
          {children}
          {error ? <p role="alert" className="text-sm text-text-danger">{error}</p> : null}
        </div>
      </ScrollArea>
      <footer className="shrink-0 border-t border-border-control px-5 py-4">
        <Button variant="primary" className="w-full" disabled={disabled} onClick={() => onOpenChange(false)}>{t("done")}</Button>
      </footer>
    </SideDrawer>
  );
}
