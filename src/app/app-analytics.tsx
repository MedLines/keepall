"use client";

import { Analytics } from "@vercel/analytics/next";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";

/**
 * Page views for the app. An item opened over the library changes only the address, so Next still reports the route as
 * "/" and Vercel would list every item as a page of its own. Naming the route keeps them grouped.
 */
export function AppAnalytics() {
  const route = usePathname().startsWith("/items/") ? { route: "/items/[id]" } : {};
  return <Analytics {...(route as ComponentProps<typeof Analytics>)} />;
}
