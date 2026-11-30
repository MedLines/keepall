import type { ReactNode } from "react";
import { IconButton } from "@/components/ui/button";
import { CloseIcon } from "@/components/ui/icons";
import { MENU_POPUP_CLASS, MENU_SEPARATOR_CLASS } from "@/components/ui/menu";
import { menuItemClassName } from "@/components/ui/menu-item";
import { cn } from "@/lib/utils";

// Specimens: an overlay's open look laid flat on a design page, drawn with the overlay's own classes so it
// reads as the real thing without its popup behaviour. Each is aria-hidden: the live example beside it is the
// accessible one. Buttons inside take tabIndex={-1} instead of sitting in an inert box, because the button spec
// (e2e/button-spec.spec.ts) has to hit-test them; anything else focusable goes in an inert wrapper.

type DialogLayout = "confirm" | "modal" | "plain";

const HEADER_PADDING: Record<DialogLayout, string> = { confirm: "px-6 py-5", modal: "px-5 py-5 sm:px-6", plain: "px-6 py-5" };

/**
 * A dialog's open look: ConfirmDialog's (actions under the body), ModalDialog's (a footer with a rule above
 * it) or the bare Dialog parts' (header, then whatever body). Pass buttons with tabIndex={-1}.
 */
export function DialogSpecimen({
  layout, title, description, closeLabel, closeDisabled = false, error, actions, children, className,
}: {
  layout: DialogLayout;
  title: string;
  description: string;
  closeLabel: string;
  closeDisabled?: boolean;
  /** ConfirmDialog's error line, above the actions. */
  error?: string;
  actions?: ReactNode;
  children?: ReactNode;
  /** Width and placement. */
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={cn("ui-popover flex w-full flex-col overflow-hidden p-0 text-start", className)}>
      <div className={cn("flex shrink-0 items-start gap-4 border-b border-border-control", HEADER_PADDING[layout])}>
        <div className="min-w-0 flex-1">
          <p className="wrap-anywhere text-xl font-semibold text-text-primary">{title}</p>
          <p className="mt-1 wrap-anywhere text-sm leading-relaxed text-text-secondary">{description}</p>
        </div>
        <IconButton aria-label={closeLabel} disabled={closeDisabled} tabIndex={-1}><CloseIcon /></IconButton>
      </div>
      {layout === "confirm" ? (
        <div className="flex flex-col gap-4 px-6 py-5">
          {children}
          {error ? <p className="text-sm text-text-danger">{error}</p> : null}
          <div className="flex flex-wrap justify-end gap-2">{actions}</div>
        </div>
      ) : null}
      {layout === "modal" ? <>
        {children ? <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-hidden px-5 py-5 sm:px-6">{children}</div> : null}
        <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-border-control px-5 py-4 sm:px-6">{actions}</div>
      </> : null}
      {layout === "plain" ? children : null}
    </div>
  );
}

export type MenuSpecimenItem = {
  label: string;
  icon?: ReactNode;
  tone?: "default" | "danger";
  /** Drawn with the item's highlight, as under the pointer or the arrow keys. */
  highlighted?: boolean;
  disabled?: boolean;
  /** A hairline before this item. */
  separated?: boolean;
  /** A second, quieter line: the item takes layout "none" and stacks the two. */
  detail?: string;
};

/** A menu's open look: the shared popup surface, item rows and hairlines, with any item drawn highlighted. */
export function MenuSpecimen({ items, className }: { items: readonly MenuSpecimenItem[]; className?: string }) {
  return (
    <div aria-hidden="true" className={cn(MENU_POPUP_CLASS, "w-full text-start", className)}>
      {items.map((item) => (
        <MenuSpecimenRow key={item.label} item={item} />
      ))}
    </div>
  );
}

function MenuSpecimenRow({ item }: { item: MenuSpecimenItem }) {
  const className = item.detail
    ? menuItemClassName({ tone: item.tone, layout: "none", className: "grid gap-0.5" })
    : menuItemClassName({ tone: item.tone });
  return <>
    {item.separated ? <div className={MENU_SEPARATOR_CLASS} /> : null}
    <div className={className} data-highlighted={item.highlighted ? "" : undefined} data-disabled={item.disabled ? "" : undefined}>
      {item.detail ? <>
        <span>{item.label}</span>
        <span className="text-xs text-text-secondary">{item.detail}</span>
      </> : <>{item.icon}{item.label}</>}
    </div>
  </>;
}

/** A page under the scrim, the way a dialog or drawer sits over the library: a few placeholder rows, then the scrim. */
export function OverlayStage({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("relative isolate w-full overflow-hidden rounded-panel border border-border-control bg-bg-canvas", className)}>
      <div className="absolute inset-0 -z-10 flex flex-col gap-3 p-5">
        <div className="h-4 w-1/3 rounded-control-xs bg-bg-raised" />
        <div className="grid flex-1 grid-cols-3 gap-3">
          <div className="rounded-card bg-bg-raised" />
          <div className="rounded-card bg-bg-raised" />
          <div className="rounded-card bg-bg-raised" />
        </div>
      </div>
      <div className="ui-backdrop absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

/** A drawer's open look: an edge panel over the stage, header with a close button, then its body. */
export function DrawerSpecimen({ title, description, closeLabel, children, side = "end" }: {
  title: string;
  description: string;
  closeLabel: string;
  children?: ReactNode;
  side?: "start" | "end";
}) {
  return (
    <OverlayStage className="h-96">
      <div className={cn(
        "absolute inset-y-0 flex w-4/5 max-w-80 flex-col overflow-hidden border-border-control bg-bg-canvas text-start shadow-menu",
        side === "end" ? "end-0 border-s" : "start-0 border-e",
      )}>
        <div className="flex flex-col gap-4 p-6">
          <div className="flex items-start justify-between gap-4">
            <p className="text-xl font-semibold text-text-primary">{title}</p>
            <IconButton aria-label={closeLabel} tabIndex={-1}><CloseIcon /></IconButton>
          </div>
          <p className="text-sm text-text-secondary">{description}</p>
          {children}
        </div>
      </div>
    </OverlayStage>
  );
}
