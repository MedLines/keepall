"use client";

import { useEffect, useRef } from "react";
import { trackEvent } from "./product-analytics";

const SETTLE_MS = 1200;

/**
 * Sends search_used once a search has settled: how many results and where, never the words. The query is
 * compared in memory only, so the same search is not counted twice while results refresh.
 */
export function useSearchAnalytics(query: string, resultCount: number, pending: boolean, scope: string): void {
  const lastSent = useRef("");
  useEffect(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      lastSent.current = "";
      return;
    }
    if (pending || normalized === lastSent.current) return;
    const timer = window.setTimeout(() => {
      lastSent.current = normalized;
      trackEvent("search_used", {
        result_count: resultCount,
        has_results: resultCount > 0,
        scope,
        word_count: normalized.split(/\s+/).length,
      });
    }, SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [query, resultCount, pending, scope]);
}
