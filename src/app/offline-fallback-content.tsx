"use client";

import { useEffect, useState } from "react";
import { safeLibraryReturnHref } from "./item-page-navigation";
import { ItemPageContent } from "./item-page-content";
import { useTranslations } from "@/i18n/use-translations";

type OfflineItem = { id: string; returnHref: string };

function itemFromCurrentUrl(): OfflineItem | null {
  const match = /^\/items\/([^/]+)$/.exec(window.location.pathname);
  if (!match) return null;

  try {
    return {
      id: decodeURIComponent(match[1]!),
      returnHref: safeLibraryReturnHref(
        new URLSearchParams(window.location.search).get("from") ?? undefined,
      ),
    };
  } catch {
    return null;
  }
}

export function OfflineFallbackContent() {
  const t = useTranslations("OfflineFallbackContent");
  const [item, setItem] = useState<OfflineItem | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setItem(itemFromCurrentUrl()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (item) {
    return <ItemPageContent itemId={item.id} returnHref={item.returnHref} />;
  }

  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="mt-4 text-sm text-text-primary">
        {t("notCached")}
      </p>
      <p className="mt-2 text-sm text-text-secondary">
        {t("libraryLocal")}
      </p>
    </main>
  );
}
