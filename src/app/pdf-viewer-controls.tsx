"use client";

import type { ReactNode } from "react";
import { useTranslations } from "@/i18n/use-translations";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/ui/primitives/icons";
import { SegmentedControl } from "@/components/ui/primitives/segmented-control";
import { ShellTopMenu } from "@/components/ui/composed/shell-top-menu";
import { MediaViewerToolbar } from "./media-viewer-toolbar";
import { IconButton } from "@/components/ui/primitives/button";
import { fieldClassName } from "@/components/ui/primitives/text-field";

const ZOOM_LEVELS = ["0.75", "1", "1.5", "2"];

/** The toolbar controls' size (page buttons, page field, zoom trigger): lg (44px) on item pages, md (36px) in Preview and the About demo. */
export type ViewerControlSize = "md" | "lg";

export function PdfViewerControls({ controlSize = "lg", view = "scroll", page = 1, pageText, pageCount, zoom = "fit", onViewChange, onZoomChange, onPreviousPage, onNextPage, onPageFocus, onPageDraftChange, onPageCommit, portalContainer }: {
  portalContainer?: HTMLElement | null;
  controlSize?: ViewerControlSize;
  view?: "scroll" | "pages"; page?: number; pageText?: string; pageCount?: number; zoom?: string;
  onViewChange?: (view: "scroll" | "pages") => void; onZoomChange?: (zoom: string) => void;
  onPreviousPage?: () => void; onNextPage?: () => void; onPageFocus?: () => void;
  onPageDraftChange?: (value: string) => void; onPageCommit?: () => void;
}) {
  const t = useTranslations("PdfViewerControls");
  const loading = pageCount === undefined;
  const counterTags = {
    label: (chunks: ReactNode) => <span className="media-viewer-counter-label">{chunks}</span>,
    field: () => <input aria-label={t("pageNumber")} inputMode="numeric" disabled={loading} className={fieldClassName({ size: controlSize, className: `${controlSize === "lg" ? "h-11" : "h-9"} w-[var(--viewer-page-input-width,3.5rem)] px-1 text-center tabular-nums` })} value={pageText ?? String(page)}
      onFocus={onPageFocus} onChange={event => onPageDraftChange?.(event.target.value)} onBlur={onPageCommit}
      onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); onPageCommit?.(); } }} />,
    suffix: (chunks: ReactNode) => <span className="whitespace-nowrap">{chunks}</span>,
    count: (chunks: ReactNode) => <span className="inline-block min-w-[var(--viewer-page-count-width,4ch)]">{chunks}</span>,
  };
  return <MediaViewerToolbar pdf
    view={<SegmentedControl label={t("view")} value={view} onChange={value => onViewChange?.(value)} disabled={loading} className="w-40" choices={[{ value: "pages", label: t("pages") }, { value: "scroll", label: t("scroll") }]} />}
    navigation={<div className="media-viewer-page-controls flex items-center gap-2">
      <IconButton size={controlSize} aria-label={t("previousPage")} disabled={loading || page === 1} onClick={onPreviousPage}><ArrowLeftIcon /></IconButton>
      <label className="media-viewer-counter flex items-center gap-1.5 text-sm tabular-nums">
        {pageCount === undefined ? t.rich("pageCounterLoading", counterTags) : t.rich("pageCounter", { ...counterTags, pages: pageCount })}
      </label>
      <span className="sr-only" role="status">{loading ? t("preparing") : t("pageStatus", { page, total: pageCount })}</span>
      <IconButton size={controlSize} aria-label={t("nextPage")} disabled={loading || page === pageCount} onClick={onNextPage}><ArrowRightIcon /></IconButton>
    </div>}
    zoom={<div className="flex items-center gap-2"><span className="sr-only">{t("zoom")}</span>
      <ShellTopMenu portalContainer={portalContainer} ariaLabel={t("zoomMenu")} value={zoom} onChange={value => onZoomChange?.(value)} disabled={loading} size={controlSize}
        options={[{ value: "fit", label: t("fitWidth") }, ...ZOOM_LEVELS.map(value => ({ value, label: t("zoomPercent", { zoom: Number(value) }) }))]} />
    </div>}
  />;
}
