import type { Metadata, Viewport } from "next";
import { oklchToHex } from "@/color-format.mjs";
import { AppAnalytics } from "../app-analytics";
import { AutomaticBackupRunner } from "../automatic-backup-runner";
import { AgentHostRunner } from "../agent-host-runner";
import { CaptureHost } from "../capture-host";
import { DevToolsEntry } from "../dev-tools-entry";
import { ProductAnalyticsRunner } from "../product-analytics-runner";
import { PwaProvider } from "../pwa-provider";
import { ItemNavigationHistory } from "../item-route-viewer";
import { THEME_INIT_SCRIPT } from "../theme-preference";
import { LANGUAGE_INIT_SCRIPT } from "@/i18n/locale-preference";
import { DocumentLanguageSync, LanguageDirectionProvider, RouteLanguageProvider } from "@/i18n/site-language";
import { SHELL_INIT_SCRIPT } from "../shell-styles";
import { WEBSITE_ORIGIN } from "../website-routes";
import { MotionProvider } from "@/components/ui/primitives/motion-provider";
import { motionCssVariables } from "@/components/ui/primitives/motion-tokens";
import { Toaster } from "@/components/ui/primitives/toaster";
import "@fontsource-variable/inter";
import "../globals.css";

// The Open Graph and Twitter images come from src/app/opengraph-image.png and twitter-image.png (with their
// .alt.txt). Images set here would replace them: this layout sits below those files, in the (app) group.
export const metadata: Metadata = {
  metadataBase: new URL(WEBSITE_ORIGIN),
  applicationName: "Keepall",
  title: "Keepall",
  description: "A personal library for links, notes, images, videos, and documents. Free, with no account. Your library stays in this browser on this device.",
  openGraph: {
    type: "website",
    siteName: "Keepall",
    title: "Keepall · Your personal library",
    description: "Keep links, notes, images, videos, and documents on your device. Free, with no account or automatic sync.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Keepall · Your personal library",
    description: "Keep links, notes, images, videos, and documents on your device. Free, with no account or automatic sync.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Keepall",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: oklchToHex("oklch(0.210330931 0.005860382 285.885132689)"),
};

export default function RootLayout({ children, viewer }: LayoutProps<"/">) {
  return (
    // LANGUAGE_INIT_SCRIPT sets lang and dir per route: a website page keeps its URL's language (/fr/… is "fr").
    <html lang="en" dir="ltr" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: LANGUAGE_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: SHELL_INIT_SCRIPT }} />
      </head>
      {/* eslint-disable-next-line shadcn/no-inline-styles -- uiMotion tiers exposed as --motion-* custom properties. */}
      <body className="bg-bg-canvas text-text-primary antialiased" style={motionCssVariables}>
        <MotionProvider>
          <RouteLanguageProvider>
            <LanguageDirectionProvider>
              <PwaProvider>
                <ItemNavigationHistory />
                <DocumentLanguageSync />
                <div id="route-content" className="contents">{children}</div>
                {viewer}
                <CaptureHost />
                <AutomaticBackupRunner />
                <AgentHostRunner />
              </PwaProvider>
              {process.env.NODE_ENV === "development" ? <DevToolsEntry /> : null}
              <Toaster />
              <AppAnalytics />
              <ProductAnalyticsRunner />
            </LanguageDirectionProvider>
          </RouteLanguageProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
