"use client";

import Link from "next/link";
import { useEffect } from "react";
import { buttonClassName } from "@/components/ui/primitives/button";
import { LogoIcon } from "@/components/ui/primitives/icons";
import { useTranslations } from "@/i18n/use-translations";
import { useDocumentTitle } from "../../document-title";

/**
 * Where connect links from @keepall/mcp 1.1.1 and earlier lead. Connecting starts in Settings, Agents now, so this
 * page only says so. It never reads the link, and nothing here can pair.
 */
export function ConnectAgent() {
  const t = useTranslations("ConnectAgent");
  useDocumentTitle([t("pageTitle")]);

  useEffect(() => {
    // The fragment holds the link's secret. Drop it from the address bar unread.
    if (location.hash) history.replaceState(null, "", location.pathname);
  }, []);

  return (
    <main className="grid min-h-dvh place-items-center bg-bg-shell p-4">
      <section aria-labelledby="connect-title" className="w-full max-w-md rounded-panel bg-bg-surface p-6 sm:p-8">
        <LogoIcon className="size-8 text-text-primary" />
        <h1 id="connect-title" className="mt-6 text-heading font-semibold text-text-primary">{t("title")}</h1>
        <p className="mt-3 text-sm leading-6 text-text-secondary">{t("body")}</p>
        <Link href="/settings#agents-connect-heading" className={buttonClassName({ variant: "primary", className: "mt-6" })}>{t("openSettings")}</Link>
      </section>
    </main>
  );
}
