"use client";

import type { ComponentProps } from "react";
import { LogoIcon } from "@/components/ui/primitives/icons";
import { LogoContextMenu } from "@/app/logo-context-menu";

/** The sidebar's brand mark as library-shell.tsx draws it when the sidebar is expanded, without its link. */
function BrandMark(props: ComponentProps<"span">) {
  return (
    // The trigger's props (and ref) land on the mark, as they land on the Link in the app.
    <span {...props} className="keepall-logo-link flex h-10 w-fit min-w-0 items-center gap-0 px-3 text-text-primary">
      <span className="flex shrink-0 items-center justify-center"><LogoIcon className="size-9" /></span>
      {/* The wordmark is the product name, the same in every language. */}
      <span className="shrink-0 text-xl font-medium leading-7">keepall</span>
    </span>
  );
}

/**
 * The real LogoContextMenu (logo-context-menu.tsx) on the sidebar's brand mark: right-click or long-press it.
 * ContextMenu is always modal, so the page shows it through this live trigger only, never held open.
 */
export function LogoMenuDemo() {
  return <LogoContextMenu><BrandMark /></LogoContextMenu>;
}
