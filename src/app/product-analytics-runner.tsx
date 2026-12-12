"use client";

import { useEffect } from "react";
import { ITEMS_CHANGED_EVENT, isEnrichItemsChanged } from "./items-events";
import { productAnalyticsEnabled, recordNewSaves, startProductAnalytics } from "./product-analytics";

/**
 * Starts PostHog and reports saves; capture_opened is tracked in CaptureHost, which every open goes through.
 * Saves are found by looking for new items when the library changes or the tab comes back into view, the same
 * moments the library reloads, so saves from the extension and from other tabs count too. Mounted in the app's
 * root layout only, never in /extension-bridge.
 */
export function ProductAnalyticsRunner() {
  useEffect(() => {
    if (!productAnalyticsEnabled()) return;
    void startProductAnalytics();
    void recordNewSaves();

    function onItemsChanged(event: Event) {
      if (!isEnrichItemsChanged(event)) void recordNewSaves();
    }
    function onVisible() {
      if (document.visibilityState === "visible") void recordNewSaves();
    }
    window.addEventListener(ITEMS_CHANGED_EVENT, onItemsChanged);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener(ITEMS_CHANGED_EVENT, onItemsChanged);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return null;
}
