"use client";

import { Dialog } from "@/components/ui/primitives/dialog";
import { useTranslations } from "@/i18n/use-translations";
import { useContext, type ComponentProps, type ReactNode, type RefObject } from "react";
import { DialogContainerContext } from "./modal-dialog";
import { CloseIcon } from "@/components/ui/primitives/icons";
import { Button, buttonClassName, iconButtonClassName } from "@/components/ui/primitives/button";
import { ScrollPanel } from "@/components/ui/primitives/scroll-panel";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  children?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  cancelRef?: RefObject<HTMLButtonElement | null>;
  returnFocusRef?: RefObject<HTMLElement | null>;
  pendingLabel?: string;
  busy?: boolean;
  onCancelWhileBusy?: () => void;
  cancelPending?: boolean;
  error?: string | null;
  confirmRef?: RefObject<HTMLButtonElement | null>;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
  /**
   * Draw the dialog inside this element instead of the document body, and not modal, so the page around it stays
   * usable: for a dialog laid into a page, such as the design site's open looks. Left out, the dialog portals to
   * the body and is modal, unless a DialogContainerContext above it provides one.
   */
  container?: ComponentProps<typeof Dialog.Portal>["container"];
};

/**
 * Modal confirmation for destructive actions only; the confirm button is always the danger variant and the dialog can't be dismissed while busy.
 *
 * @import import { ConfirmDialog } from "@/components/ui/composed/confirm-dialog";
 */
export function ConfirmDialog({
  open,
  title,
  description,
  children,
  confirmLabel,
  cancelLabel: cancelLabelProp,
  cancelRef,
  returnFocusRef,
  pendingLabel: pendingLabelProp,
  busy = false,
  onCancelWhileBusy,
  cancelPending = false,
  error = null,
  confirmRef,
  onConfirm,
  onOpenChange,
  container: containerProp,
}: ConfirmDialogProps) {
  const t = useTranslations("Dialogs");
  const inherited = useContext(DialogContainerContext);
  const container = containerProp ?? inherited;
  const cancelLabel = cancelLabelProp ?? t("cancel");
  const pendingLabel = pendingLabelProp ?? t("working");
  return (
    <Dialog.Root
      open={open}
      {...(container ? { modal: false } : {})}
      disablePointerDismissal={busy}
      onOpenChange={(nextOpen, eventDetails) => {
        if (!nextOpen && busy) {
          eventDetails.cancel();
          return;
        }
        onOpenChange(nextOpen);
      }}
    >
      <Dialog.Portal container={container}>
        <Dialog.Backdrop className="ui-backdrop fixed inset-0 z-[80]" />
        <Dialog.Viewport className="fixed inset-0 z-[80]">
          {/* The page-level scroll for a dialog taller than the screen; the dialog's own controls stay the tab stops. */}
          <ScrollPanel className="size-full" viewportProps={{ tabIndex: -1 }} contentClassName="grid place-items-center min-h-full p-4">
          <Dialog.Popup
            className="confirm-dialog-popup ui-popover w-full max-w-112 overflow-hidden p-0 outline-none"
            initialFocus={cancelRef ?? confirmRef}
            finalFocus={returnFocusRef ? () => returnFocusRef.current?.isConnected ? returnFocusRef.current : true : undefined}
          >
            <div className="flex items-start gap-4 border-b border-border-control px-6 py-5">
              <div className="min-w-0 flex-1">
                <Dialog.Title className="wrap-anywhere text-xl font-semibold text-text-primary">
                  {title}
                </Dialog.Title>
                <Dialog.Description className="mt-1 wrap-anywhere text-sm leading-relaxed text-text-secondary">
                  {description}
                </Dialog.Description>
              </div>
              <Dialog.Close
                className={iconButtonClassName()}
                aria-label={t("close")}
                disabled={busy}
              >
                <CloseIcon />
              </Dialog.Close>
            </div>
            <div className="flex flex-col gap-4 px-6 py-5">
              {children}
              {error ? <p className="text-sm text-text-danger" role="alert">{error}</p> : null}
              <div className="flex flex-wrap justify-end gap-2">
                {busy && onCancelWhileBusy ? <Button onClick={onCancelWhileBusy} disabled={cancelPending}>
                  {cancelPending ? t("cancelling") : cancelLabel}
                </Button> : <Dialog.Close ref={cancelRef} className={buttonClassName()} disabled={busy}>
                  {cancelLabel}
                </Dialog.Close>}
                <Button ref={confirmRef} variant="danger" disabled={busy} onClick={onConfirm}>
                  {busy ? pendingLabel : confirmLabel}
                </Button>
              </div>
            </div>
          </Dialog.Popup>
          </ScrollPanel>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
