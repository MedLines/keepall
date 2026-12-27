"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { returnInPlace } from "./item-open-in-place";
import { readItemNavigation } from "./item-navigation-snapshot";
import { ItemPreviewTransition } from "./item-view-transition";
import { holdPageOnBack } from "./use-unsaved-changes-guard";
import { useTranslations } from "@/i18n/use-translations";
import { wrapTab } from "@/components/ui/primitives/dialog";

/** Subscribe before Next's history listener so it cannot commit the return eagerly. */
export function ItemNavigationHistory() {
  const router = useRouter();
  useLayoutEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onPopState = (event: PopStateEvent) => {
      if (holdPageOnBack(event)) return;
      if (timer !== null) clearTimeout(timer);
      if (window.location.pathname !== "/" || !document.querySelector("[data-item-route-viewer]")) return;
      event.stopImmediatePropagation();
      const href = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      // Leave popstate's eager React commit, preserving the selected history entry.
      timer = setTimeout(() => { if (!returnInPlace(href)) router.replace(href, { scroll: false }); }, 0);
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
      if (timer !== null) clearTimeout(timer);
    };
  }, [router]);
  return null;
}

/** Longer than the 200ms the shared image takes to grow (.item-image-morph in transitions.css). */
const INERT_AFTER_MS = 400;

/** The item page an old item address is being replaced with, until the viewer opens on it. */
let redirect: { href: string; returnHref: string } | null = null;

/**
 * Call before replacing an old item address with the item's page. Whatever came before that address may not be the
 * library, so on this one history entry Escape opens `returnHref` instead of going back.
 */
export function returnToLibraryOnEscape(href: string, returnHref: string) {
  redirect = { href, returnHref };
}

/**
 * The full item over the library, opened by LibraryItemViewer or the intercepted /items/[id] route; the URL is its open
 * state, so Escape and Back both go back in history, except after an old item address (see returnToLibraryOnEscape).
 * Built by hand rather than on Dialog: it must render in the route commit so shared images exist when React captures
 * the new view, and Dialog.Portal only mounts its popup in a later commit.
 */
export function ItemRouteViewer({ itemId, children }: { itemId: string; children: ReactNode }) {
  const t = useTranslations("ItemRouteViewer");
  const router = useRouter();
  const viewerRef = useRef<HTMLDivElement>(null);
  const snapshot = readItemNavigation(itemId);
  const fade = snapshot?.animate && !snapshot.fromPreview && snapshot.item.type !== "image" && snapshot.item.type !== "document";

  useLayoutEffect(() => {
    const background = document.getElementById("route-content");
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const wasInert = background?.inert ?? false;
    // Focus is already in the viewer and Tab stays there. Marking the library inert restyles every card, so that waits
    // until the opening animation is over.
    const inertTimer = setTimeout(() => { if (background) background.inert = true; }, INERT_AFTER_MS);
    // An attribute, not a saved and restored style: a drawer that closes meanwhile restores its own. Base UI watches
    // body's attributes too, so a dialog that outlives the viewer takes the lock over.
    document.body.toggleAttribute("data-item-viewer-open", true);
    viewerRef.current?.focus({ preventScroll: true });
    // Kept on the history entry, so it still holds when Back returns to the viewer.
    if (redirect?.href === window.location.pathname + window.location.search) {
      window.history.replaceState({ ...window.history.state, libraryHref: redirect.returnHref }, "");
    }
    redirect = null;
    return () => {
      clearTimeout(inertTimer);
      if (background) background.inert = wasInert;
      document.body.toggleAttribute("data-item-viewer-open", false);
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [router]);

  return <ItemPreviewTransition itemId={itemId}>
    <div ref={viewerRef} data-item-route-viewer role="dialog" aria-modal="true" aria-label={t("fullItemView")} tabIndex={-1}
      // oxlint-disable-next-line design-system/no-rebuilt-primitives -- a route, not a Dialog: Dialog.Portal mounts its popup a commit after the route's, so the view transition into the item would find nothing to morph to
      className={`fixed inset-0 z-[60] overflow-hidden bg-bg-canvas outline-none${fade ? " item-viewer-enter" : ""}`}
      onKeyDown={event => {
        // A dialog opened from the item handles its own keys; its events still bubble here through the portal.
        if ((event.target as HTMLElement).closest('[role="dialog"]') !== event.currentTarget) return;
        if (event.defaultPrevented) return;
        if (event.key === "Escape") {
          // Escape belongs to an open menu or dialog. Base UI moves focus into it a frame after showing it, so until
          // then the key still lands on the item, and this handler runs before the one that closes the popup.
          if (document.querySelector(':is([role="menu"], [role="dialog"], [role="alertdialog"])[data-open]')) return;
          event.preventDefault();
          const libraryHref: string | undefined = window.history.state?.libraryHref;
          if (libraryHref) router.push(libraryHref);
          else router.back();
          return;
        }
        wrapTab(event);
      }}>
      {children}
    </div>
  </ItemPreviewTransition>;
}
