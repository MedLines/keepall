"use client";

import { Dialog, type DialogRootChangeEventDetails } from "@/components/ui/primitives/dialog";
import { useTranslations } from "@/i18n/use-translations";
import { createContext, useContext, type ComponentProps, type FocusEventHandler, type KeyboardEventHandler, type ReactNode, type RefObject } from "react";
import { ScrollArea } from "@/components/ui/primitives/scroll-area";
import { CloseIcon } from "@/components/ui/primitives/icons";
import { iconButtonClassName } from "@/components/ui/primitives/button";
import { ScrollPanel } from "@/components/ui/primitives/scroll-panel";

/**
 * The `container` a ModalDialog or ConfirmDialog below it uses when it passes none: a page that lays a whole app
 * composite out in place (the design site's open looks) provides it, so the composite's own dialog draws there.
 * Nothing provides it in the app, so dialogs there portal to the body.
 */
export const DialogContainerContext = createContext<ComponentProps<typeof Dialog.Portal>["container"]>(undefined);

/**
 * Modal for forms and editors with a fixed header and footer and scrolling content; use ConfirmDialog for destructive yes/no questions.
 *
 * @import import { ModalDialog } from "@/components/ui/composed/modal-dialog";
 */
export function ModalDialog({
  open, onOpenChange, title, description, busy = false, closeLabel,
  size = "compact", children, footer, onSubmit, onDismiss, onFocusCapture, initialFocus, onKeyDown, onKeyUp, container: containerProp,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  busy?: boolean;
  closeLabel?: string;
  size?: "compact" | "editor";
  children?: ReactNode;
  footer: ReactNode;
  onSubmit?: () => void;
  onDismiss?: (details: DialogRootChangeEventDetails) => void;
  onFocusCapture?: FocusEventHandler<HTMLElement>;
  initialFocus?: RefObject<HTMLElement | null>;
  onKeyDown?: KeyboardEventHandler<HTMLElement>;
  onKeyUp?: KeyboardEventHandler<HTMLElement>;
  /**
   * Draw the dialog inside this element instead of the document body, and not modal, so the page around it stays
   * usable: for a dialog laid into a page, such as the design site's open looks. Left out, the dialog portals to
   * the body and is modal, unless a DialogContainerContext above it provides one.
   */
  container?: ComponentProps<typeof Dialog.Portal>["container"];
}) {
  const t = useTranslations("Dialogs");
  const inherited = useContext(DialogContainerContext);
  const container = containerProp ?? inherited;
  const content = <>
    {children ? (
      <ScrollArea className="flex min-h-0 flex-1 flex-col" viewportClassName="scroll-fade min-h-0 flex-1">
        <div className="flex flex-col gap-5 px-5 py-5 sm:px-6">{children}</div>
      </ScrollArea>
    ) : null}
    <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-border-control px-5 py-4 sm:px-6">{footer}</footer>
  </>;
  return (
    <Dialog.Root
      open={open} disablePointerDismissal={busy} {...(container ? { modal: false } : {})}
      onOpenChange={(nextOpen, details) => {
        if (!nextOpen && busy) { details.cancel(); return; }
        if (!nextOpen && onDismiss) { onDismiss(details); return; }
        onOpenChange(nextOpen);
      }}
    >
      <Dialog.Portal container={container}>
        <Dialog.Backdrop className="ui-backdrop fixed inset-0 z-[80]" />
        <Dialog.Viewport className="fixed inset-0 z-[80]">
          {/* The page-level scroll for a dialog taller than the screen; the dialog's own controls stay the tab stops. */}
          <ScrollPanel className="size-full" viewportProps={{ tabIndex: -1 }} contentClassName="grid place-items-center min-h-full p-4">
          <Dialog.Popup initialFocus={initialFocus} onKeyDown={onKeyDown} onKeyUp={onKeyUp} onFocusCapture={onFocusCapture} className={`confirm-dialog-popup ui-popover flex w-full flex-col overflow-hidden p-0 outline-none ${size === "editor" ? "h-[min(44rem,calc(100dvh-2rem))] max-w-168" : "max-h-[calc(100dvh-2rem)] max-w-120"}`}>
            <div className="flex shrink-0 items-start gap-4 border-b border-border-control px-5 py-5 sm:px-6">
              <div className="min-w-0 flex-1">
                <Dialog.Title className="wrap-anywhere text-xl font-semibold text-text-primary">{title}</Dialog.Title>
                <Dialog.Description className="mt-1 wrap-anywhere text-sm leading-relaxed text-text-secondary">{description}</Dialog.Description>
              </div>
              <Dialog.Close aria-label={closeLabel ?? t("close")} disabled={busy} className={iconButtonClassName()}><CloseIcon /></Dialog.Close>
            </div>
            {onSubmit ? (
              <form className="flex min-h-0 flex-1 flex-col"
                onSubmit={(event) => { event.preventDefault(); if (!busy) onSubmit(); }}
                onKeyDown={(event) => {
                  if ((event.target as HTMLElement).closest("[role=dialog]") !== event.currentTarget.closest("[role=dialog]")) return;
                  if (!event.defaultPrevented && (event.ctrlKey || event.metaKey) && event.key === "Enter") {
                    event.preventDefault();
                    if (!busy) event.currentTarget.requestSubmit();
                  }
                }}
              >{content}</form>
            ) : content}
          </Dialog.Popup>
          </ScrollPanel>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
