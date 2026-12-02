import { Select as BaseSelect } from "@base-ui/react/select";
import type { ComponentProps } from "react";
import { withBaseClass } from "./base-ui-class";
import { MENU_POPUP_CLASS } from "./menu";

function Popup({ className, ...props }: ComponentProps<typeof BaseSelect.Popup>) {
  return <BaseSelect.Popup {...props} className={withBaseClass(MENU_POPUP_CLASS, className)} />;
}

/**
 * Base UI's Select for choosing one value (or several) from a list; Popup brings the shared menu surface.
 *
 * Compose Root, Trigger, Portal, Positioner, Popup and List; items take menuItemClassName(), and MenuHoverList adds the gliding highlight.
 *
 * @import import { Select } from "@/components/ui/primitives/select";
 */
export const Select = { ...BaseSelect, Popup };
