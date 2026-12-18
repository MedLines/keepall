"use client";

import { useEffect, useSyncExternalStore } from "react";
import { subscribeToLanguage } from "@/i18n/locale-preference";
import { analyticsPath } from "@/domain/product-analytics";
import { ITEMS_CHANGED_EVENT, isEnrichItemsChanged } from "./items-events";
import { subscribeToTheme } from "./theme-preference";
import {
  analyticsSharingOn,
  productAnalyticsEnabled,
  recordNewSaves,
  refreshContextProperties,
  sendDailyLibrarySummary,
  startProductAnalytics,
  subscribeToAnalyticsSharing,
  trackEvent,
} from "./product-analytics";

const STORE_HOST = "chromewebstore.google.com";

/**
 * Starts PostHog and reports app-wide events: saves, Chrome Web Store clicks, app installs and the daily
 * library summary. capture_opened and the other feature events are tracked where they happen.
 * Saves are found by looking for new items when the library changes or the tab comes back into view, the same
 * moments the library reloads, so saves from the extension and from other tabs count too. Starts and stops with
 * the Settings switch, without a reload. Mounted in the app's root layout only, never in /extension-bridge.
 */
export function ProductAnalyticsRunner() {
  const sharing = useSyncExternalStore(subscribeToAnalyticsSharing, analyticsSharingOn, () => false);
  useEffect(() => {
    // Checked first: it reads a `?analytics=` switch in the address, which can change `sharing`.
    const enabled = productAnalyticsEnabled();
    if (!sharing || !enabled) return;
    void startProductAnalytics();
    void recordNewSaves();
    void sendDailyLibrarySummary();

    function onItemsChanged(event: Event) {
      if (!isEnrichItemsChanged(event)) void recordNewSaves();
    }
    function onVisible() {
      if (document.visibilityState === "visible") void recordNewSaves();
    }
    // One listener for every Chrome Web Store link, on the website and in the app.
    function onClick(event: MouseEvent) {
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || new URL(link.href, location.href).host !== STORE_HOST) return;
      trackEvent("extension_store_clicked", {
        page: analyticsPath(location.pathname),
        placement: link.closest("footer") ? "footer" : link.closest("nav") ? "navigation" : "page",
      });
    }
    function onInstalled() {
      trackEvent("app_installed");
      refreshContextProperties();
    }
    window.addEventListener(ITEMS_CHANGED_EVENT, onItemsChanged);
    document.addEventListener("visibilitychange", onVisible);
    document.addEventListener("click", onClick, { capture: true });
    window.addEventListener("appinstalled", onInstalled);
    const stopLanguage = subscribeToLanguage(refreshContextProperties);
    const stopTheme = subscribeToTheme(refreshContextProperties);
    return () => {
      window.removeEventListener(ITEMS_CHANGED_EVENT, onItemsChanged);
      document.removeEventListener("visibilitychange", onVisible);
      document.removeEventListener("click", onClick, { capture: true });
      window.removeEventListener("appinstalled", onInstalled);
      stopLanguage();
      stopTheme();
    };
  }, [sharing]);
  return null;
}
