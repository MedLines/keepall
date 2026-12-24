"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { lazy, useEffect, useLayoutEffect } from "react";
import { preloadItemPage, setItemOpensInPlace } from "./item-open-in-place";
import { safeLibraryReturnHref } from "./item-page-navigation";
import { ItemRouteViewer } from "./item-route-viewer";
// The item page's stylesheet, loaded with the library and not with the page's code. Next holds back every update on
// screen while a stylesheet that came with late code downloads, so typing or clicking meanwhile would be lost.
import "./article-content.css";

const ItemPageContent = lazy(async () => {
  try {
    return { default: (await preloadItemPage()).ItemPageContent };
  } catch {
    // The code is gone after a new release, or the network failed. The address is the item's own page, so load that.
    window.location.reload();
    return new Promise<never>(() => {});
  }
});

/**
 * The full item over the library when the library opened it. Only the address changed, so the route is still "/" and
 * nothing waits for the server. A direct visit or a reload gets the page at /items/[id].
 */
export function LibraryItemViewer() {
  const pathname = usePathname();
  useLayoutEffect(() => {
    setItemOpensInPlace(true);
    return () => setItemOpensInPlace(false);
  }, []);
  useEffect(() => {
    // Safari has no requestIdleCallback.
    const timer = window.setTimeout(() => void preloadItemPage().catch(() => {}), 1_000);
    return () => window.clearTimeout(timer);
  }, []);
  const id = pathname.startsWith("/items/") ? pathname.slice("/items/".length) : "";
  return id ? <OpenItem key={id} itemId={decodeURIComponent(id)} /> : null;
}

function OpenItem({ itemId }: { itemId: string }) {
  const returnHref = safeLibraryReturnHref(useSearchParams().get("from") ?? undefined);
  return <ItemRouteViewer itemId={itemId}><ItemPageContent itemId={itemId} returnHref={returnHref} /></ItemRouteViewer>;
}
