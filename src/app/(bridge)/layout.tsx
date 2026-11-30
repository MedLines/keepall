import type { Metadata } from "next";
import type { ReactNode } from "react";
import { LANGUAGE_INIT_SCRIPT } from "@/i18n/locale-preference";
import { WEBSITE_ORIGIN } from "../website-routes";

export const metadata: Metadata = {
  metadataBase: new URL(WEBSITE_ORIGIN),
  title: "Keepall",
  robots: { index: false, follow: false },
};

/**
 * Root layout for /extension-bridge, the hidden frame the Chrome extension saves through. Every save
 * waits for it to load, so it skips the app's providers, runners, fonts, styles and analytics
 * (see ../(app)/layout.tsx). It keeps the language script: the bridge's error replies use the saved language.
 */
export default function BridgeLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LANGUAGE_INIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
