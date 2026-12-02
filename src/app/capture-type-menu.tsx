"use client";

import { Menu } from "@/components/ui/primitives/menu";
import { ChevronDownIcon, LinkIcon, NoteIcon, SelectionCheckedIcon } from "@/components/ui/primitives/icons";
import { iconButtonClassName } from "@/components/ui/primitives/button";
import { Tooltip } from "@/components/ui/primitives/tooltip";
import { useTranslations } from "@/i18n/use-translations";
import { heldPositionerProps } from "@/lib/held-in-place";

type Props = {
  value: "link" | "note";
  disabled: boolean;
  onChange: (value: "link" | "note") => void;
  /** Holds the menu open in place and draws it into `portalContainer`, for the design site. Left out, the chevron opens it. */
  open?: boolean;
  portalContainer?: HTMLElement | null;
};

export function CaptureTypeMenu({ value, disabled, onChange, open, portalContainer }: Props) {
  const t = useTranslations("Capture");
  return (
    <Menu.Root modal={false} disabled={disabled} {...(open === undefined ? {} : { open, onOpenChange: () => {} })}>
      <Tooltip content={t("changeType")} describe={false}><Menu.Trigger className={iconButtonClassName({ size: "sm" })} aria-label={t("changeType")}>
        <ChevronDownIcon />
      </Menu.Trigger></Tooltip>
      <Menu.Portal container={portalContainer}>
        <Menu.Positioner align="end" sideOffset={4} collisionPadding={8} positionMethod="fixed" {...heldPositionerProps(open)} className={`z-[80] ${open === undefined ? "data-[anchor-hidden]:invisible" : ""}`}>
          <Menu.Popup aria-label={t("saveAs")} className="w-44 max-w-[calc(100vw-1rem)]">
            <Menu.RadioGroup value={value} onValueChange={(next) => {
              if (next === "link" || next === "note") onChange(next);
            }}>
              {(["link", "note"] as const).map((type) => (
                <Menu.RadioItem key={type} value={type} closeOnClick
                  className="ui-menu-item flex items-center gap-2 text-sm outline-none data-[highlighted]:bg-bg-active data-[disabled]:opacity-50">
                  {type === "link" ? <LinkIcon className="size-4" /> : <NoteIcon className="size-4" />}
                  <span>{t(`saveAsType.${type}`)}</span>
                  <Menu.RadioItemIndicator className="ms-auto"><SelectionCheckedIcon className="size-4" /></Menu.RadioItemIndicator>
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
