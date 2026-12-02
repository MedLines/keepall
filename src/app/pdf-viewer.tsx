"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import type { DocumentItem } from "@/domain/document";
import { useTranslations } from "@/i18n/use-translations";
import { PdfPage } from "./pdf-page";
import { PdfViewerControls, type ViewerControlSize } from "./pdf-viewer-controls";
import { usePdfDocument } from "./use-pdf-document";
import { PdfScroll, type PdfScrollHandle } from "./pdf-scroll";
import { usePdfPageSizes } from "./use-pdf-page-sizes";
import { PdfLoadingPaper, PdfViewerLoading } from "./document-loading-content";
import { Button, buttonClassName } from "@/components/ui/primitives/button";


export function PdfViewer({ item, controlSize }: { item: DocumentItem; controlSize?: ViewerControlSize }) {
  const t = useTranslations("PdfViewer");
  const { state, retry } = usePdfDocument(item);
  if (state.status === "loading") return <PdfViewerLoading controlSize={controlSize} />;
  if (state.status === "error") return <div className="grid justify-items-start gap-3">
    <p role="alert">{state.message}</p>
    <div className="flex flex-wrap gap-2">
      <Button size="lg" onClick={retry}>{t("retry")}</Button>
      <Link href="/settings#storage" className={buttonClassName({ size: "lg" })}>{t("openBackups")}</Link>
    </div>
  </div>;
  return <LoadedPdf key={state.key} document={state.document} noText={state.noText} controlSize={controlSize} />;
}

function LoadedPdf({ document, noText, controlSize }: { document: PDFDocumentProxy; noText: boolean; controlSize?: ViewerControlSize }) {
  const t = useTranslations("PdfViewer");
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState("fit");
  const [view, setView] = useState<"scroll" | "pages">("scroll");
  const scroll = useRef<PdfScrollHandle>(null);
  const pageFrame = useRef<HTMLDivElement>(null);
  const { layout, retry } = usePdfPageSizes(document);
  const [pageDraft, setPageDraft] = useState<string | null>(null);
  const pageText = pageDraft ?? String(page);
  function goToPage(number: number) {
    setPageDraft(null);
    setPage(number);
    scroll.current?.goToPage(number);
  }
  function jumpToPage() {
    const number = Number(pageText);
    const edited = pageDraft !== null;
    setPageDraft(null);
    if (edited && Number.isInteger(number) && pageText.trim()) goToPage(Math.max(1, Math.min(document.numPages, number)));
  }
  useLayoutEffect(() => {
    const frame = pageFrame.current;
    const main = frame?.closest<HTMLElement>("[data-document-scroll]");
    const toolbar = main?.querySelector<HTMLElement>("[data-pdf-toolbar]");
    if (!frame || !main || !toolbar) return;
    const gap = Number.parseFloat(getComputedStyle(frame.parentElement!).rowGap) || 0;
    const inset = toolbar.getBoundingClientRect().height + (Number.parseFloat(getComputedStyle(toolbar).top) || 0) + gap;
    main.scrollTo({ top: frame.getBoundingClientRect().top - main.getBoundingClientRect().top + main.scrollTop - inset, behavior: "instant" });
  }, [page, view]);
  return <section aria-label={t("pdfViewer")} className="media-viewer-frame grid min-w-0 shrink-0 gap-4">
    <PdfViewerControls controlSize={controlSize} view={view} page={page} pageText={pageText} pageCount={document.numPages} zoom={zoom}
      onViewChange={setView} onZoomChange={setZoom} onPreviousPage={() => goToPage(page - 1)} onNextPage={() => goToPage(page + 1)}
      onPageFocus={() => setPageDraft(String(page))} onPageDraftChange={setPageDraft} onPageCommit={jumpToPage} />
    {layout.status === "ready" ? <PdfScroll key={zoom} document={document} sizes={layout.sizes} zoom={zoom} view={view} startPage={page} onPageChange={setPage} ref={scroll} />
      : view === "pages" ? <div ref={pageFrame} className="min-w-0"><PdfPage document={document} number={page} zoom={zoom} /></div>
      : layout.status === "error" ? <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">{t("scrollFailed")}<Button size="sm" onClick={retry}>{t("retryScroll")}</Button></div>
      : <PdfLoadingPaper />}

    {noText ? <p className="rounded-input border border-border-control bg-bg-raised p-3 text-sm text-text-secondary">{t("noText")}</p> : null}
  </section>;
}
