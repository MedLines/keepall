import { createContext } from "react";

/** Whether an item is open over the library, for the few parts that react to it without redrawing every card. */
export const ItemOverLibraryContext = createContext(false);

let opensInPlace = false;

/** True while the library's own viewer is there to show an item (see LibraryItemViewer). */
export const itemOpensInPlace = () => opensInPlace;
export function setItemOpensInPlace(value: boolean) { opensInPlace = value; }

/** The item page's code, ready before the first item opens. */
export const preloadItemPage = () => import("./item-page-content");

/**
 * Opens an item over the library, or returns from one, by changing only the address: Next keeps the library's route
 * and updates usePathname in a React transition, so the shared image still animates. Returns false when the page needs
 * a real navigation.
 */
export function navigateInPlace(href: string): boolean {
  if (!opensInPlace) return false;
  const { href: address, pathname } = window.location;
  // The address moves at once and the screen a moment later, so a double-click lands here twice.
  if (new URL(href, address).href === address) return true;
  // A second card clicked before the first one opened takes its place in history.
  const replace = pathname.startsWith("/items/") && !document.querySelector("[data-item-route-viewer]");
  window.history[replace ? "replaceState" : "pushState"](null, "", href);
  return true;
}

/** The way back through history: the address has already moved, and Next reads the route from that history entry. */
export function returnInPlace(href: string): boolean {
  if (!opensInPlace) return false;
  window.history.replaceState(null, "", href);
  return true;
}
