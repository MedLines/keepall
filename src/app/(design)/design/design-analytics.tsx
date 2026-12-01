"use client";

import { Analytics } from "@vercel/analytics/next";

/**
 * Vercel Analytics for the design site, behind its own client boundary. Rendered straight from this root layout,
 * the Analytics reference would be shared with the app's root layout, and Next would list this layout's chunks
 * for it on every app route.
 */
export function DesignAnalytics() {
  return <Analytics />;
}
