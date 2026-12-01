"use client";

import { ScrollArea } from "@/components/ui/scroll-area";
import { Select } from "@/components/ui/select";
import { TooltipContent, TooltipPrimitive } from "@/components/ui/tooltip";
import { useId, type ReactNode } from "react";
import { MenuHoverList } from "@/components/ui/menu-hover-list";
import { CheckIcon, ChevronDownIcon } from "@/components/ui/icons";
import { buttonClassName, iconButtonClassName } from "@/components/ui/button";
import { menuItemClassName } from "@/components/ui/menu-item";
import { useTranslations } from "@/i18n/use-translations";
import { heldPositionerProps } from "./held-in-place";

type Option<T extends string> = {
  value: T;
  label: string;
  icon?: ReactNode;
  count?: number;
};

type Props<T extends string> = {
  ariaLabel: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
  /** Trigger shows only the icon; dropdown options keep labels. */
  iconOnly?: boolean;
  triggerIcon?: ReactNode;
  /** Emphasize trigger when a non-default value is active (e.g. type filter). */
  emphasized?: boolean;
  showCheckmark?: boolean;
  className?: string;
  disabled?: boolean;
  portalContainer?: HTMLElement | null;
  /**
   * Holds the list open (true) or shut (false), for a page that shows it open in place, such as the design site:
   * not modal and kept on its side. Left out, the trigger opens and closes it.
   */
  open?: boolean;
  /** Associate a visible <label htmlFor> with a full-width form field. */
  id?: string;
  /**
   * - toolbar: an lg icon square with iconOnly, otherwise a text trigger at `size` (md, 36px, by default).
   * - field: full-width form control paired with a visible label.
   * - control: 44px settings-row trigger, the same button as the Theme control beside it.
   */
  variant?: "toolbar" | "field" | "control";
  /** The toolbar text trigger's button size: md (36px) by default, lg (44px) in a row of 44px controls. */
  size?: "md" | "lg";
};

/**
 * Single-choice dropdown (Select) for the top bar and forms; use it instead of a native select.
 *
 * @import import { ShellTopMenu } from "@/app/shell-top-menu";
 */
export function ShellTopMenu<T extends string>({
  ariaLabel,
  value,
  options,
  onChange,
  iconOnly = false,
  triggerIcon,
  emphasized = false,
  showCheckmark = true,
  className = "",
  disabled = false,
  portalContainer,
  open,
  id,
  variant = "toolbar",
  size = "md",
}: Props<T>) {
  const tooltipId = useId();
  const common = useTranslations("Common");
  const field = variant === "field";
  const triggerClassName = variant === "control"
    ? buttonClassName({ size: "lg", className })
    : iconOnly ? iconButtonClassName({ size: "lg", className: `${emphasized ? "ui-selected" : ""} ${className}` }) : buttonClassName({ variant: emphasized ? "primary" : "secondary", size, className });
  const activeOption =
    options.find((option) => option.value === value) ?? options[0];

  const menu = (
    <Select.Root<T>
      disabled={disabled}
      {...(open === undefined ? {} : { open, onOpenChange: () => {}, modal: false })}
      value={value}
      onValueChange={(nextValue) => {
        if (nextValue !== null) onChange(nextValue);
      }}
    >
      <Select.Trigger
        id={id}
        {...(field
          ? {}
          : { render: <TooltipPrimitive.Trigger delay={350} />, "aria-describedby": tooltipId })}
        className={
          field
            ? `flex w-full min-w-0 items-center justify-between gap-2 text-start ${className}`
            : triggerClassName
        }
        aria-label={field ? undefined : common("labelValue", { label: ariaLabel, value: activeOption?.label ?? "" })}
      >
        {triggerIcon ?? activeOption?.icon}
        {iconOnly ? (
          <span className="sr-only">{activeOption?.label}</span>
        ) : (
          <Select.Value>{activeOption?.label}</Select.Value>
        )}
        {!iconOnly ? <ChevronDownIcon className={field ? undefined : "text-text-secondary"} /> : null}
      </Select.Trigger>
      <Select.Portal container={portalContainer}>
        <Select.Positioner
          align={field ? "start" : "end"}
          alignItemWithTrigger={false}
          sideOffset={8}
          collisionPadding={8}
          positionMethod="fixed"
          {...heldPositionerProps(open)}
          className={`z-[90] ${open === undefined ? "data-[anchor-hidden]:invisible" : ""}`}
        >
          <Select.Popup className={`shell-select-popup flex flex-col overflow-hidden ${open === undefined ? "max-h-[min(24rem,var(--available-height))]" : "max-h-96"} min-w-[max(9rem,var(--anchor-width))] max-w-[calc(100vw-1rem)]`}>
            <ScrollArea className="flex min-h-0 flex-col" viewportClassName="min-h-0 flex-1">
            <Select.List aria-label={ariaLabel}>
              <MenuHoverList>
                {options.map((option) => (
                  <Select.Item
                    key={option.value}
                    value={option.value}
                    label={option.label}
                    className={menuItemClassName({ className: `shell-select-option ${option.value === value ? "font-medium" : ""}` })}
                  >
                    {option.icon}
                    <Select.ItemText className="flex-1 whitespace-nowrap">{option.label}</Select.ItemText>
                    {option.count !== undefined ? (
                      <span className="ps-2 text-xs tabular-nums text-text-secondary">
                        {option.count}
                      </span>
                    ) : null}
                    {showCheckmark ? <span aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center">
                      {option.value === value ? <CheckIcon className="size-4" /> : null}
                    </span> : null}
                  </Select.Item>
                ))}
              </MenuHoverList>
            </Select.List>
            </ScrollArea>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );

  if (field) return menu;

  return (
    <TooltipPrimitive.Root>
      {menu}
      <TooltipContent id={tooltipId} container={portalContainer} collisionPadding={8}>{common("labelValue", { label: ariaLabel, value: activeOption?.label ?? "" })}</TooltipContent>
    </TooltipPrimitive.Root>
  );
}
