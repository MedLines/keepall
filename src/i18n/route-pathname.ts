import { usePathname } from "next/navigation";

/**
 * The current route's pathname, or null outside Next's router. The extension drawer bundle swaps this
 * module for ./route-pathname.extension.ts (scripts/build-extension-preview.mjs), so next/navigation
 * and Next's server code stay out of the extension.
 */
export function useRoutePathname(): string | null {
  return usePathname() as string | null;
}
