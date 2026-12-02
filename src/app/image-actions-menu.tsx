"use client";

import { Menu } from "@/components/ui/primitives/menu";
import { useRef } from "react";
import { useImageToolActions } from "./image-tools-panel";
import { CloseIcon, DeleteIcon, ImageIcon, MoreIcon, OcrIcon, PaletteIcon, RefreshIcon } from "@/components/ui/primitives/icons";
import { iconButtonClassName } from "@/components/ui/primitives/button";
import { menuItemClassName } from "@/components/ui/primitives/menu-item";
import { Tooltip } from "@/components/ui/primitives/tooltip";
import { useTranslations } from "@/i18n/use-translations";

export function CurrentImageMenu({ busy, canRemove, onReplace, onRemove, label: labelProp }: {
  busy: boolean;
  canRemove: boolean;
  onReplace: () => void;
  onRemove: () => void;
  label?: string;
}) {
  const t = useTranslations("ImageActionsMenu");
  const label = labelProp ?? t("currentImageActions");
  const openingDialog = useRef(false);
  const tools = useImageToolActions();
  return (
    <Menu.Root modal={false} onOpenChange={(open) => { if (open) openingDialog.current = false; }}>
      <Tooltip content={label} describe={false}><Menu.Trigger className={iconButtonClassName({ size: "lg", variant: "overlay", className: "pointer-events-auto" })} aria-label={label} disabled={busy}>
        <MoreIcon />
      </Menu.Trigger></Tooltip>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={4} collisionPadding={8} positionMethod="fixed" className="z-[60] data-[anchor-hidden]:invisible">
          <Menu.Popup aria-label={label} className="w-56 max-w-[calc(100vw-1rem)]" finalFocus={() => openingDialog.current ? false : true}>
            <Menu.Item className={menuItemClassName({ className: "data-[disabled]:opacity-50" })} disabled={busy || tools.disabled} onClick={tools.onPalette}>
              <PaletteIcon />{tools.paletteLabel}
            </Menu.Item>
            <Menu.Item className={menuItemClassName({ className: "data-[disabled]:opacity-50" })} disabled={busy || tools.disabled} title={t("readTextHint")} onClick={tools.onReadText}>
              <OcrIcon />{tools.textLabel}
            </Menu.Item>
            {tools.retryLabel ? <Menu.Item className={menuItemClassName({ className: "data-[disabled]:opacity-50" })} disabled={busy || tools.disabled} onClick={tools.onRetry}>
              <RefreshIcon />{tools.retryLabel}
            </Menu.Item> : null}
            {tools.running ? <Menu.Item className={menuItemClassName()} onClick={tools.onCancel}>
              <CloseIcon />{t("cancelAnalysis")}
            </Menu.Item> : null}
            <Menu.Separator />
            <Menu.Item className={menuItemClassName({ className: "data-[disabled]:opacity-50" })} disabled={busy || tools.running} onClick={onReplace}>
              <ImageIcon />{t("replace")}
            </Menu.Item>
            {canRemove ? (
              <>
                <Menu.Separator />
                <Menu.Item className={menuItemClassName({ tone: "danger", className: "data-[disabled]:opacity-50" })} disabled={busy || tools.running} onClick={() => { openingDialog.current = true; onRemove(); }}>
                  <DeleteIcon />{t("remove")}
                </Menu.Item>
              </>
            ) : null}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

