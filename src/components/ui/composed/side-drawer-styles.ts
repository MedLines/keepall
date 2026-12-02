import { iconButtonClassName } from "@/components/ui/primitives/button";

/** The drawer header's classes: SideDrawer draws them, and the extension drawer reads them by name through capture styles. */
export const sideDrawerHeaderStyles = {
  header: "flex shrink-0 items-start gap-4 px-7 py-6",
  heading: "min-w-0 flex-1",
  title: "wrap-anywhere text-heading font-semibold tracking-tight",
  description: "mt-1 wrap-anywhere text-sm leading-relaxed text-text-secondary",
  close: iconButtonClassName({ className: "disabled:cursor-not-allowed" }),
} as const;
