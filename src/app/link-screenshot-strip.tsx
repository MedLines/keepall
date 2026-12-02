"use client";

import type { LinkItem } from "@/domain/link";
import { linkScreenshots } from "@/domain/link-screenshot";
import { useThumbnailObjectUrl } from "./use-thumbnail-object-url";
import { useTranslations } from "@/i18n/use-translations";
import { ScrollPanel } from "@/components/ui/primitives/scroll-panel";

/** `screenshot` is the screenshot's 1-based number, or null for the page preview. */
type StripOption = { assetId: string; screenshot: number | null };

/** Thumbnails for a link's page preview (optional) and screenshots, in that order. */
export function linkStripOptions(link: LinkItem, includePreview: boolean): StripOption[] {
  return [
    ...(includePreview && link.previewAssetId ? [{ assetId: link.previewAssetId, screenshot: null }] : []),
    ...linkScreenshots(link).map((shot, index) => ({ assetId: shot.assetId, screenshot: index + 1 })),
  ];
}

export function LinkScreenshotStrip({ link, selected, onSelect, includePreview = false, label, className = "" }: {
  link: LinkItem;
  selected: string | null;
  onSelect: (assetId: string) => void;
  includePreview?: boolean;
  label?: string;
  className?: string;
}) {
  const t = useTranslations("LinkScreenshotStrip");
  if (!linkScreenshots(link).length) return null;
  const options = linkStripOptions(link, includePreview);
  // The thumbnails are the tab stops; the viewport stays out of the tab order, as the native scroller was.
  return <ScrollPanel orientation="horizontal" role="group" aria-label={label ?? t("screenshots")} className={className} viewportProps={{ tabIndex: -1 }}>
    <div className="flex gap-2 p-0.5">
      {options.map((option) => <StripThumb key={option.assetId} option={option} selected={option.assetId === selected} onSelect={onSelect} />)}
    </div>
  </ScrollPanel>;
}

function StripThumb({ option, selected, onSelect }: { option: StripOption; selected: boolean; onSelect: (assetId: string) => void }) {
  const t = useTranslations("LinkScreenshotStrip");
  const url = useThumbnailObjectUrl(option.assetId);
  const label = option.screenshot === null ? t("pagePreview") : t("screenshot", { number: option.screenshot });
  // oxlint-disable-next-line design-system/no-rebuilt-primitives -- a screenshot thumbnail is the hit area, not a button control
  return <button type="button" aria-pressed={selected} aria-label={label} onClick={() => onSelect(option.assetId)}
    className={`relative h-14 w-22 shrink-0 overflow-hidden rounded-input border bg-bg-surface transition-[border-color,opacity] ${selected ? "border-border-selected ring-1 ring-border-selected" : "border-border-control opacity-70 hover:opacity-100"}`}>
    {/* eslint-disable-next-line @next/next/no-img-element -- local IndexedDB object URL */}
    {url ? <img alt="" src={url} className="size-full object-cover object-top" /> : null}
  </button>;
}
