"use client";

import { useState } from "react";
import { IconButton } from "@/components/ui/button";
import { DeleteIcon, EditIcon, GridIcon, PinIcon } from "@/components/ui/icons";
import { TOOLTIP_CLASS, Tooltip, TooltipPrimitive, TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useTranslations } from "@/i18n/use-translations";

export type TipSide = "bottom" | "top" | "inline-start" | "inline-end";
export type TipContent = "name" | "shortcut" | "long";

/** A live button with a name, a name and shortcut, or a sentence that wraps. */
export function ContentTooltip({ content }: { content: TipContent }) {
  const t = useTranslations("SiteDesign");
  if (content === "name") return <Tooltip content={t("tooltip.edit")} describe={false}><IconButton aria-label={t("tooltip.edit")}><EditIcon /></IconButton></Tooltip>;
  if (content === "shortcut") return <Tooltip content={t("tooltip.gridShortcut")}><IconButton aria-label={t("tooltip.grid")}><GridIcon /></IconButton></Tooltip>;
  return <Tooltip content={t("tooltip.long")} className="max-w-48"><IconButton aria-label={t("tooltip.pin")}><PinIcon /></IconButton></Tooltip>;
}

/** A toolbar of tooltipped buttons sharing one provider, so the second hint opens without the delay. */
export function TooltipToolbar() {
  const t = useTranslations("SiteDesign");
  return (
    <TooltipProvider delay={350}>
      <div className="flex gap-2">
        <Tooltip content={t("tooltip.edit")} describe={false}><IconButton aria-label={t("tooltip.edit")}><EditIcon /></IconButton></Tooltip>
        <Tooltip content={t("tooltip.pin")} describe={false}><IconButton aria-label={t("tooltip.pin")}><PinIcon /></IconButton></Tooltip>
        <Tooltip content={t("tooltip.delete")} describe={false}><IconButton variant="danger-ghost" aria-label={t("tooltip.delete")}><DeleteIcon /></IconButton></Tooltip>
      </div>
    </TooltipProvider>
  );
}

/** Held-open examples keep their side and alignment instead of flipping near the viewport edge. */
const HOLD_SIDE = { side: "none", align: "none" } as const;

/** Where the trigger sits in a specimen, so the tooltip has room on its side. */
const SPECIMEN_ALIGN: Record<TipSide, string> = { bottom: "pt-2", top: "items-end pb-2", "inline-start": "items-center", "inline-end": "items-center" };

/**
 * The real tooltip held open for the page: Tooltip's own parts with the popup portalled into this example
 * instead of the body, so it sits in the page flow beside its trigger. Inert, so it is a picture, not a control.
 */
export function TooltipSpecimen({ content, side = "bottom" }: { content: TipContent; side?: TipSide }) {
  const t = useTranslations("SiteDesign");
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const kind = {
    name: { text: t("tooltip.edit"), label: t("tooltip.edit"), icon: <EditIcon /> },
    shortcut: { text: t("tooltip.gridShortcut"), label: t("tooltip.grid"), icon: <GridIcon /> },
    long: { text: t("tooltip.long"), label: t("tooltip.pin"), icon: <PinIcon /> },
  }[content];
  return (
    <div ref={setContainer} inert className={`relative flex h-28 w-full justify-center ${SPECIMEN_ALIGN[side]}`}>
      {container ? (
        <TooltipPrimitive.Root open>
          <TooltipPrimitive.Trigger render={<IconButton aria-label={kind.label} />}>{kind.icon}</TooltipPrimitive.Trigger>
          {/* TooltipContent's parts and surface, with collision flipping off: in the page flow the held-open
              tooltip stays on its side however the page is scrolled. */}
          <TooltipPrimitive.Portal container={container}>
            <TooltipPrimitive.Positioner side={side} sideOffset={8} collisionAvoidance={HOLD_SIDE}>
              <TooltipPrimitive.Popup className={cn(TOOLTIP_CLASS, content === "long" && "max-w-48")}>{kind.text}</TooltipPrimitive.Popup>
            </TooltipPrimitive.Positioner>
          </TooltipPrimitive.Portal>
        </TooltipPrimitive.Root>
      ) : null}
    </div>
  );
}
