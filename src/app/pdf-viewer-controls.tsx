"use client";

import type { ReactNode } from "react";
import { useTranslations } from "@/i18n/use-translations";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/ui/icons";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ShellTopMenu } from "./shell-top-menu";
import { MediaViewerToolbar } from "./media-viewer-toolbar";
import { iconButtonClassName } from "@/components/ui/button";

// Viewer controls follow --viewer-control-size: 44px (lg) on item pages, 36px (md) in Preview and the About demos.
// eslint-disable-next-line keepall/button-class -- viewer controls take their square from --viewer-control-size, which each viewer surface sets
const BUTTON = iconButtonClassName({ size: "lg", className: "size-[var(--viewer-control-size,2.75rem)] disabled:opacity-40" });
const ZOOM_LEVELS = ["0.75", "1", "1.5", "2"];

export function PdfViewerControls({ view = "scroll", page = 1, pageText, pageCount, zoom = "fit", onViewChange, onZoomChange, onPreviousPage, onNextPage, onPageFocus, onPageDraftChange, onPageCommit, portalContainer }: {
  portalContainer?: HTMLElement | null;
  view?: "scroll" | "pages"; page?: number; pageText?: string; pageCount?: number; zoom?: string;
  onViewChange?: (view: "scroll" | "pages") => void; onZoomChange?: (zoom: string) => void;
  onPreviousPage?: () => void; onNextPage?: () => void; onPageFocus?: () => void;
  onPageDraftChange?: (value: string) => void; onPageCommit?: () => void;
}) {
  const t = useTranslations("PdfViewerControls");
  const loading = pageCount === undefined;
  const counterTags = {
    label: (chunks: ReactNode) => <span className="media-viewer-counter-label">{chunks}</span>,
    field: () => <input aria-label={t("pageNumber")} inputMode="numeric" disabled={loading} className="ui-field h-[var(--viewer-control-size,2.75rem)] w-[var(--viewer-page-input-width,3.5rem)] px-1 text-center text-sm tabular-nums" value={pageText ?? String(page)}
      onFocus={onPageFocus} onChange={event => onPageDraftChange?.(event.target.value)} onBlur={onPageCommit}
      onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); onPageCommit?.(); } }} />,
    suffix: (chunks: ReactNode) => <span className="whitespace-nowrap">{chunks}</span>,
    count: (chunks: ReactNode) => <span className="inline-block min-w-[var(--viewer-page-count-width,4ch)]">{chunks}</span>,
  };
  return <MediaViewerToolbar pdf
    view={<SegmentedControl label={t("view")} value={view} onChange={value => onViewChange?.(value)} disabled={loading} className="w-40" choices={[{ value: "pages", label: t("pages") }, { value: "scroll", label: t("scroll") }]} />}
    navigation={<div className="media-viewer-page-controls flex items-center gap-2">
      {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- viewer controls take their square from --viewer-control-size, not an IconButton size */}
      <button type="button" className={BUTTON} aria-label={t("previousPage")} disabled={loading || page === 1} onClick={onPreviousPage}><ArrowLeftIcon /></button>
      <label className="media-viewer-counter flex items-center gap-1.5 text-sm tabular-nums">
        {pageCount === undefined ? t.rich("pageCounterLoading", counterTags) : t.rich("pageCounter", { ...counterTags, pages: pageCount })}
      </label>
      <span className="sr-only" role="status">{loading ? t("preparing") : t("pageStatus", { page, total: pageCount })}</span>
      {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- viewer controls take their square from --viewer-control-size, not an IconButton size */}
      <button type="button" className={BUTTON} aria-label={t("nextPage")} disabled={loading || page === pageCount} onClick={onNextPage}><ArrowRightIcon /></button>
    </div>}
    zoom={<div className="flex items-center gap-2 text-sm text-text-secondary"><span className="sr-only">{t("zoom")}</span>
      <ShellTopMenu portalContainer={portalContainer} ariaLabel={t("zoomMenu")} value={zoom} onChange={value => onZoomChange?.(value)} disabled={loading} className="h-[var(--viewer-control-size,2.75rem)] text-text-primary"
        options={[{ value: "fit", label: t("fitWidth") }, ...ZOOM_LEVELS.map(value => ({ value, label: t("zoomPercent", { zoom: Number(value) }) }))]} />
    </div>}
  />;
}
