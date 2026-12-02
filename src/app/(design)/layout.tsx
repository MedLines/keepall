import type { Metadata } from "next";
import type { ReactNode } from "react";
import { motionCssVariables } from "@/components/ui/primitives/motion-tokens";
import { THEME_INIT_SCRIPT } from "../theme-preference";
import { DESIGN_ORIGIN } from "../design-site";
import { DesignAnalytics } from "./design/design-analytics";
import { DesignProviders } from "./design/design-providers";
import "@fontsource-variable/inter";
import "../globals.css";

// Canonical URLs point at design.keepall.app, so www.keepall.app/design is never a duplicate. The site
// stays out of search results for now; flip `index` when it is ready to be found.
export const metadata: Metadata = {
  metadataBase: new URL(DESIGN_ORIGIN),
  applicationName: "Keepall Design",
  robots: { index: false, follow: true },
};

/**
 * Root layout for the design site (/design, and design.keepall.app through the rewrite in next.config.ts).
 * It keeps the app's theme script, fonts and styles but none of its providers or runners: the site opens
 * no IndexedDB, registers no service worker and renders in English only (see DesignProviders).
 */
export default function DesignLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" dir="ltr" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      {/* eslint-disable-next-line shadcn/no-inline-styles -- uiMotion tiers exposed as --motion-* custom properties. */}
      <body className="bg-bg-canvas text-text-primary antialiased" style={motionCssVariables}>
        <DesignProviders>{children}</DesignProviders>
        <DesignAnalytics />
      </body>
    </html>
  );
}
