"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";
import { itemOpensInPlace, navigateInPlace, preloadItemPage } from "./item-open-in-place";

/** Opens an item over the library at once. Where the item needs its own route, only links the user approaches are prepared. */
export function ItemOpenLink(props: Omit<ComponentProps<typeof Link>, "prefetch" | "href" | "onNavigate"> & { href: string }) {
  const [intent, setIntent] = useState(false);
  const prepare = () => {
    if (itemOpensInPlace()) void preloadItemPage().catch(() => {});
    else setIntent(true);
  };
  return <Link {...props} prefetch={intent}
    onNavigate={event => { if (navigateInPlace(props.href)) event.preventDefault(); }}
    onPointerEnter={event => { prepare(); props.onPointerEnter?.(event); }}
    onFocus={event => { prepare(); props.onFocus?.(event); }}
    onTouchStart={event => { prepare(); props.onTouchStart?.(event); }}
  />;
}
