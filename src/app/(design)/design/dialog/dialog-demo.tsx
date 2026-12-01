"use client";

import type { ReactNode } from "react";
import { buttonClassName, iconButtonClassName } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { DocumentIcon } from "@/components/ui/document-icon";
import { CloseIcon } from "@/components/ui/icons";
import { useTranslations } from "@/i18n/use-translations";
import { cn } from "@/lib/utils";
import { InlineLayer } from "../inline-layer";

const noop = () => {};

/** The Dialog parts' header: title, description and close button, as the skill's Dialog assembly draws it. */
function DialogHeader({ title, description }: { title: string; description: string }) {
  const t = useTranslations("SiteDesign");
  return (
    <div className="flex items-start gap-4 border-b border-border-control px-6 py-5">
      <div className="min-w-0 flex-1">
        <Dialog.Title className="text-xl font-semibold text-text-primary">{title}</Dialog.Title>
        <Dialog.Description className="mt-1 text-sm text-text-secondary">{description}</Dialog.Description>
      </div>
      <Dialog.Close aria-label={t("componentGuide.close")} className={iconButtonClassName()}><CloseIcon /></Dialog.Close>
    </div>
  );
}

/** Backdrop, viewport and popup at one layer: z-[80] for a dialog, z-[90] for one over another dialog. */
function DialogLayer({ layer, width, container, children }: { layer: "base" | "above"; width: string; container?: HTMLElement; children: ReactNode }) {
  const z = layer === "base" ? "z-[80]" : "z-[90]";
  return (
    <Dialog.Portal container={container}>
      <Dialog.Backdrop className={cn("ui-backdrop fixed inset-0", z)} />
      <Dialog.Viewport className={cn("fixed inset-0 grid place-items-center overflow-y-auto p-4", z)}>
        <Dialog.Popup initialFocus={container ? false : undefined} className={cn("confirm-dialog-popup ui-popover flex w-full flex-col overflow-hidden p-0 outline-none", width)}>{children}</Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Portal>
  );
}

/** The compare view's body: the two saved versions side by side, the added words marked. */
function CompareBody() {
  const t = useTranslations("SiteDesign");
  return (
    <div className="grid gap-px bg-border-control sm:grid-cols-2">
      <div className="flex flex-col gap-2 bg-bg-control px-6 py-5">
        <p className="text-xs font-medium text-text-secondary">{t("dialog.before")}</p>
        <p className="text-sm leading-relaxed text-text-primary">{t("dialog.beforeText")}</p>
      </div>
      <div className="flex flex-col gap-2 bg-bg-control px-6 py-5">
        <p className="text-xs font-medium text-text-secondary">{t("dialog.after")}</p>
        <p className="text-sm leading-relaxed text-text-primary">{t.rich("dialog.afterText", { added: (chunks) => <mark className="rounded-control-xs bg-bg-diff-added px-0.5 text-text-diff-added">{chunks}</mark> })}</p>
      </div>
    </div>
  );
}

/** A wide compare view built from the bare Dialog parts. Every value is invented. */
export function CompareDialogDemo() {
  const t = useTranslations("SiteDesign");
  return (
    <Dialog.Root>
      <Dialog.Trigger className={buttonClassName()}>{t("dialog.compareTitle")}</Dialog.Trigger>
      <DialogLayer layer="base" width="max-w-2xl">
        <DialogHeader title={t("dialog.compareTitle")} description={t("dialog.compareDescription")} />
        <CompareBody />
      </DialogLayer>
    </Dialog.Root>
  );
}

/**
 * The compare view held open in place (InlineLayer): the same parts, not modal, portalled into the box, so the
 * backdrop covers the box instead of the page.
 */
export function CompareDialogOpenLook() {
  const t = useTranslations("SiteDesign");
  return (
    <InlineLayer className="h-96 rounded-panel bg-bg-canvas">
      {(container) => (
        <Dialog.Root open onOpenChange={noop} modal={false}>
          <DialogLayer layer="base" width="max-w-2xl" container={container}>
            <DialogHeader title={t("dialog.compareTitle")} description={t("dialog.compareDescription")} />
            <CompareBody />
          </DialogLayer>
        </Dialog.Root>
      )}
    </InlineLayer>
  );
}

/** A dialog that opens a second one over it, one layer up (z-[90]). Every value is invented. */
export function NestedDialogDemo() {
  const t = useTranslations("SiteDesign");
  const files = [
    { name: t("dialog.fileOne"), format: "pdf" as const },
    { name: t("dialog.fileTwo"), format: "markdown" as const },
    { name: t("dialog.fileThree"), format: "text" as const },
  ];
  return (
    <Dialog.Root>
      <Dialog.Trigger className={buttonClassName()}>{t("dialog.importTitle")}</Dialog.Trigger>
      <DialogLayer layer="base" width="max-w-md">
        <DialogHeader title={t("dialog.importTitle")} description={t("dialog.importDescription")} />
        <div className="flex flex-col items-start gap-4 px-6 py-5">
          <p className="text-sm text-text-primary">{t("dialog.importBody")}</p>
          <Dialog.Root>
            <Dialog.Trigger className={buttonClassName()}>{t("dialog.showFiles")}</Dialog.Trigger>
            <DialogLayer layer="above" width="max-w-sm">
              <DialogHeader title={t("dialog.filesTitle")} description={t("dialog.filesDescription")} />
              <ul className="flex flex-col gap-3 px-6 py-5">
                {files.map((file) => (
                  <li key={file.name} className="flex items-center gap-2 text-sm text-text-primary"><DocumentIcon format={file.format} /><span>{file.name}</span></li>
                ))}
              </ul>
            </DialogLayer>
          </Dialog.Root>
        </div>
      </DialogLayer>
    </Dialog.Root>
  );
}
