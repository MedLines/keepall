import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Field heights, the text button heights, so a field and the buttons in its row line up
 * (components.css .ui-field-sm/md/lg): sm 32px, md 36px, lg 44px.
 */
export type FieldSize = "sm" | "md" | "lg";

const FIELD_SIZE_CLASSES: Record<FieldSize, string> = { sm: "ui-field-sm", md: "ui-field-md", lg: "ui-field-lg" };

/** Single-line .ui-field input: a closed height (lg 44px by default), 12px padding, text-sm. */
export function fieldClassName({ size = "lg", className }: { size?: FieldSize; className?: string } = {}) {
  return cn("ui-field", FIELD_SIZE_CLASSES[size], "px-3 text-sm font-normal", className);
}

type Props = Omit<ComponentProps<"input">, "className" | "size"> & {
  /** Visible label; it is also the input's accessible name. */
  label: ReactNode;
  /** Helper text under the input, announced as its description. */
  hint?: ReactNode;
  /** Field height, matching the buttons beside it. Defaults to lg (44px). */
  size?: FieldSize;
  className?: string;
  inputClassName?: string;
};

/**
 * Labelled single-line text input for dialogs and forms; the visible label is also its accessible name.
 *
 * A labelled text input for dialogs and forms: label above (text-sm medium), 8px gap, optional hint.
 * Every other prop (value, defaultValue, placeholder, onChange, type, …) goes to the native input.
 *
 * @import import { TextField } from "@/components/ui/primitives/text-field";
 */
export function TextField({ label, hint, size = "lg", className, inputClassName, ...input }: Props) {
  const hintId = useId();
  return <label className={cn("grid gap-2 text-sm font-medium text-text-primary", className)}>
    {label}
    <input className={fieldClassName({ size, className: inputClassName })} aria-describedby={hint ? hintId : undefined} {...input} />
    {hint ? <span id={hintId} className="min-w-0 wrap-anywhere text-sm font-normal text-text-secondary">{hint}</span> : null}
  </label>;
}
