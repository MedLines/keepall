import { Children, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * Visual role, layered on .ui-control (globals.css):
 * - secondary: .ui-secondary. bg-button-secondary fill and border-button-secondary edge, text-secondary; hover lays
 *   bg-active over the fill + text-primary. Picker chips (xs) keep the bg-control surface, so .ui-selected stands out.
 * - primary: .ui-primary. One per surface. White in the dark theme — never a mid-grey.
 * - danger: the confirm action of a destructive dialog.
 * - danger-ghost: a destructive entry point on a neutral surface, such as Empty Trash.
 * - ghost: no border and no fill at rest, text-secondary; hover and focus take bg-raised + text-primary, press the
 *   usual scale. For controls that sit flush in a surface that already frames them (the top-bar notice, browse
 *   triggers, borderless close squares). On a dark media surface, the surface sets --button-ghost-ink: currentColor
 *   and --button-ghost-hover to a tint of its foreground, so the control inherits it (video-player.module.css).
 * - overlay: a control floating over an image: bg-surface at 95% with an 8px backdrop blur and the control
 *   hairline, so it reads on any picture; hover bg-raised + text-primary.
 */
export type ButtonVariant = "secondary" | "primary" | "danger" | "danger-ghost" | "ghost" | "overlay";

/**
 * Text button sizes. The size sets everything: height, text-side padding, icon-side padding, the gap
 * between icon and text, type and icon (components.css .ui-button). Callers only place the button.
 * - xs: 28px; 10px text side, 8px icon side, 4px gap; 12px text, 14px icon. Picker chips and browse triggers in
 *   dense capture and review panels.
 * - sm: 32px; 12px text side, 10px icon side, 6px gap; 14px text, 16px icon. Compact rows and inline actions.
 * - md: 36px; 12px text side, 10px icon side, 6px gap; 14px text, 16px icon. Dialogs and panels.
 * - lg: 44px; 16px text side, 12px icon side, 6px gap; 16px text, 18px icon. Page-level actions and settings rows.
 *
 * The gap is a fixed value per size, not derived from the padding. All sizes are medium weight.
 */
export type ButtonSize = "xs" | "sm" | "md" | "lg";

/** Icon button squares, the sm, md and lg text button heights, all with an 18px glyph: sm 32px, md 36px (dialog close), lg 44px (top bar). There is no xs square. */
export type IconButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  secondary: "ui-control ui-secondary",
  primary: "ui-control ui-primary",
  danger: "ui-control border-border-danger bg-bg-danger text-text-danger",
  "danger-ghost": "ui-control text-text-danger",
  ghost: "ui-control ui-ghost",
  overlay: "ui-control ui-overlay",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: "ui-button ui-button-xs",
  sm: "ui-button ui-button-sm",
  md: "ui-button ui-button-md",
  lg: "ui-button ui-button-lg",
};

const ICON_SIZE_CLASSES: Record<IconButtonSize, string> = {
  sm: "ui-icon-button size-8",
  md: "ui-icon-button size-9",
  lg: "ui-icon-button size-11",
};

const DISABLED = "disabled:opacity-(--opacity-disabled)";

type ButtonStyle = { variant?: ButtonVariant; size?: ButtonSize; className?: string };
type IconButtonStyle = { variant?: ButtonVariant; size?: IconButtonSize; className?: string };

/** Classes for elements that render their own button, such as Base UI triggers. */
export function buttonClassName({ variant = "secondary", size = "md", className }: ButtonStyle = {}) {
  return cn("inline-flex items-center justify-center", VARIANT_CLASSES[variant], SIZE_CLASSES[size], DISABLED, className);
}

/** Classes for icon-only elements that render their own button. Always pair with an aria-label. */
export function iconButtonClassName({ variant = "secondary", size = "md", className }: IconButtonStyle = {}) {
  return cn("flex shrink-0 items-center justify-center", VARIANT_CLASSES[variant], ICON_SIZE_CLASSES[size], DISABLED, className);
}

type ButtonProps = ComponentProps<"button"> & ButtonStyle;

/**
 * Text button for every action; pick the variant by role (one primary per surface, danger only to confirm a destructive dialog) and the size by placement.
 *
 * @import import { Button } from "@/components/ui/primitives/button";
 */
export function Button({ variant = "secondary", size = "md", className, type = "button", children, ...props }: ButtonProps) {
  // Bare text becomes a span so the icon-side padding rule can see which side the icon is on.
  const content = Children.map(children, (child) => (typeof child === "string" || typeof child === "number" ? <span>{child}</span> : child));
  return <button type={type} className={buttonClassName({ variant, size, className })} {...props}>{content}</button>;
}

type IconButtonProps = ComponentProps<"button"> & IconButtonStyle & { "aria-label": string };

/**
 * Square icon-only button for actions an icon alone makes clear (close, more, toolbar toggles); always give it an aria-label.
 *
 * @import import { IconButton } from "@/components/ui/primitives/button";
 */
export function IconButton({ variant = "secondary", size = "md", className, type = "button", ...props }: IconButtonProps) {
  return <button type={type} className={iconButtonClassName({ variant, size, className })} {...props} />;
}
