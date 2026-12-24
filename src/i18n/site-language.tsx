"use client";

import { DirectionProvider } from "@/components/ui/primitives/direction-provider";
import { usePathname } from "next/navigation";
import { useLayoutEffect, type ReactNode } from "react";
import { syncDocumentLanguage } from "./locale-preference";
import { languageDirection } from "./locales";
import { siteLanguageOf } from "@/app/website-routes";
import { RouteLanguageContext, useLanguage } from "./use-translations";

/** Gives every component below the language of the route's URL. Rendered once, in the root layout. */
export function RouteLanguageProvider({ children }: { children: ReactNode }) {
  return <RouteLanguageContext value={siteLanguageOf(usePathname())}>{children}</RouteLanguageContext>;
}

/**
 * Keeps <html lang> on the current route's language across client-side navigations, for example
 * from /fr/about to the app at /. Rendered once, in the root layout.
 */
export function DocumentLanguageSync() {
  const pathname = usePathname();
  // A layout effect, so the app re-renders in its own language before the new route paints.
  useLayoutEffect(() => syncDocumentLanguage(pathname), [pathname]);
  return null;
}

/**
 * Tells Base UI the interface's direction, so its keyboard navigation (tabs, menus, sliders), scroll
 * areas and logical popup sides (`side="inline-end"`) follow <html dir>. Rendered once, in the root layout.
 */
export function LanguageDirectionProvider({ children }: { children: ReactNode }) {
  return <DirectionProvider direction={languageDirection(useLanguage())}>{children}</DirectionProvider>;
}
