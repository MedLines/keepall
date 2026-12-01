"use client";

import Link from "next/link";
import { useRef, type ComponentProps } from "react";
import { LogoIcon } from "@/components/ui/icons";
import { Menu } from "@/components/ui/menu";
import { menuItemClassName } from "@/components/ui/menu-item";
import { useTranslations } from "@/i18n/use-translations";
import { LogoContextMenu } from "@/app/logo-context-menu";
import { useSitePath } from "@/app/use-site-path";
import { IN_PLACE, InlineLayer } from "../inline-layer";

const noop = () => {};
/** LogoContextMenu's links (logo-context-menu.tsx), in its order. */
const LINKS = [["/about", "about"], ["/help", "help"], ["/contact", "contact"], ["/changelog", "changelog"], ["/privacy", "privacy"]] as const;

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

/** The real LogoContextMenu (logo-context-menu.tsx) on the sidebar's brand mark: right-click or long-press it. */
export function LogoMenuDemo() {
  return <LogoContextMenu><BrandMark /></LogoContextMenu>;
}

/**
 * The logo menu held open in place (InlineLayer). ContextMenu is always modal, so holding it open would hide the
 * rest of the page; this is the same popup and link items with Menu's root, not modal (ContextMenu's Portal,
 * Popup and items are Menu's), anchored where a right-click on the mark would land.
 */
export function LogoMenuOpenLook() {
  const t = useTranslations("LogoMenu");
  const sitePath = useSitePath();
  const point = useRef<HTMLSpanElement>(null);
  return (
    <InlineLayer className="h-80">
      {(container) => (
        <Menu.Root open onOpenChange={noop} modal={false}>
          <div className="flex justify-center p-4 sm:justify-start sm:ps-10">
            <span className="relative"><BrandMark /><span ref={point} className="absolute start-8 top-7" /></span>
          </div>
          <Menu.Portal container={container}>
            <Menu.Positioner anchor={point} side="bottom" align="start" sideOffset={0} collisionPadding={8} collisionAvoidance={IN_PLACE} className="z-[60]">
              <Menu.Popup aria-label={t("label")} className="w-48">
                {LINKS.map(([href, key]) => (
                  <Menu.LinkItem key={href} render={<Link href={sitePath(href)} />} {...(key === "help" ? { "data-highlighted": "" } : {})}
                    className={menuItemClassName({ layout: "none" })}>
                    {t(key)}
                  </Menu.LinkItem>
                ))}
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      )}
    </InlineLayer>
  );
}
