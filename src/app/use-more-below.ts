"use client";

import { useCallback, useRef } from "react";

/**
 * For a scroller whose bar is hidden: marks it `data-more-below` while content runs past its bottom edge, so
 * browsers without scroll-driven animations (scroll-fade) can still fade that edge (library.css).
 */
export function useMoreBelow() {
  const cleanup = useRef<(() => void) | null>(null);
  return useCallback((element: HTMLElement | null) => {
    cleanup.current?.();
    cleanup.current = null;
    // Browsers with scroll-driven animations fade the edge through scroll-fade already.
    if (!element || typeof ResizeObserver === "undefined" || CSS.supports?.("animation-timeline: scroll()")) return;
    const update = () => element.toggleAttribute("data-more-below", element.scrollTop + element.clientHeight < element.scrollHeight - 1);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    for (const child of element.children) observer.observe(child);
    element.addEventListener("scroll", update, { passive: true });
    cleanup.current = () => { observer.disconnect(); element.removeEventListener("scroll", update); };
  }, []);
}
