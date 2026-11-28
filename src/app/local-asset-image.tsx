"use client";

import { useAssetObjectUrl } from "./use-asset-object-url";
import { useCallback, useState } from "react";
import { useTranslations } from "@/i18n/use-translations";

export function LocalAssetImage({ assetId, alt, pendingImageUrls }: {
  assetId: string;
  alt: string;
  pendingImageUrls?: ReadonlyMap<string, string>;
}) {
  const pendingUrl = pendingImageUrls?.get(assetId);
  const [unavailableId, setUnavailableId] = useState<string | null>(null);
  const unavailable = useCallback(() => setUnavailableId(assetId), [assetId]);
  const savedUrl = useAssetObjectUrl(pendingUrl ? null : assetId, { onUnavailable: unavailable });
  const url = pendingUrl ?? savedUrl;
  const t = useTranslations("LocalAssetImage");

  if (unavailableId === assetId) return <span role="img" aria-label={alt || t("image")} className="text-sm text-text-secondary">{alt ? t("unavailableWithAlt", { alt }) : t("unavailable")}</span>;
  if (!url) {
    return <span role="img" aria-label={alt || t("image")} className="text-sm text-text-secondary">{t("loading")}</span>;
  }
  // eslint-disable-next-line @next/next/no-img-element -- local IndexedDB object URL
  return <img src={url} alt={alt || t("image")} onError={unavailable} className="media-outline my-5 block h-auto max-h-[48rem] max-w-full rounded-input object-contain" />;
}

