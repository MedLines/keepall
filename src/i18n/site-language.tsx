"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect } from "react";
import { syncDocumentLanguage } from "./locale-preference";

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
