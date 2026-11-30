"use client";

import { ScrollPanel } from "@/components/ui/scroll-panel";
import { TooltipPrimitive } from "@/components/ui/tooltip";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from "pdfjs-dist";
import { PdfScroll, type PdfScrollHandle } from "../pdf-scroll";
import { usePdfPageSizes } from "../use-pdf-page-sizes";
import { PdfViewerControls } from "../pdf-viewer-controls";
import { useTranslations } from "@/i18n/use-translations";

function SamplePdfPages({ document, page, zoom, view, onPageChange, scrollRef }: {
  document: PDFDocumentProxy; page: number; zoom: string; view: "pages" | "scroll";
  onPageChange: (page: number) => void; scrollRef: RefObject<PdfScrollHandle | null>;
}) {
  const t = useTranslations("AboutFeatureDemos");
  const { layout, retry } = usePdfPageSizes(document);
  return layout.status === "ready" ? <PdfScroll key={zoom} document={document} sizes={layout.sizes} zoom={zoom} view={view} startPage={page} onPageChange={onPageChange} ref={scrollRef} />
    // oxlint-disable-next-line design-system/no-rebuilt-primitives -- an About-page demo control drawn by the landing CSS, not an app Button
    : layout.status === "error" ? <button className="ui-control kd-button" type="button" onClick={retry}>{t("retryPages")}</button>
    : <p role="status">{t("preparingPages")}</p>;
}

export function SamplePdf({ portalContainer }: { portalContainer: HTMLElement | null }) {
  const t = useTranslations("AboutFeatureDemos");
  const scrollRef = useRef<PdfScrollHandle>(null);
  const [document, setDocument] = useState<PDFDocumentProxy | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState<string | null>(null);
  const [view, setView] = useState<"pages" | "scroll">("pages");
  const [zoom, setZoom] = useState("fit");
  useEffect(() => {
    let active = true;
    let task: PDFDocumentLoadingTask | undefined;
    const controller = new AbortController();
    void fetch("/marketing/demos/field-notes.pdf", { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Sample PDF unavailable");
        const bytes = new Uint8Array(await response.arrayBuffer());
        const { openPdf } = await import("@/persistence/pdf-document");
        if (!active) return;
        task = await openPdf(bytes);
        if (!active) { await task.destroy(); return; }
        const loaded = await task.promise;
        if (active) setDocument(loaded);
      }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; controller.abort(); void task?.destroy(); };
  }, [attempt]);
  function goToPage(number: number) { setDraft(null); setPage(number); scrollRef.current?.goToPage(number); }
  function commitPage() {
    const number = Number(draft);
    if (draft?.trim() && Number.isInteger(number)) goToPage(Math.max(1, Math.min(2, number)));
    else setDraft(null);
  }
  return <TooltipPrimitive.Provider><div className="kd-pdf">
    <PdfViewerControls portalContainer={portalContainer} view={view} page={page} pageText={draft ?? String(page)} pageCount={document?.numPages} zoom={zoom}
      onViewChange={setView} onZoomChange={setZoom} onPreviousPage={() => goToPage(page - 1)} onNextPage={() => goToPage(page + 1)}
      onPageFocus={() => setDraft(String(page))} onPageDraftChange={setDraft} onPageCommit={commitPage} />
    <ScrollPanel className="kd-pdf-pages" viewportClassName="kd-pdf-viewport" viewportProps={{ "data-document-scroll": true, tabIndex: 0, "aria-label": t("pdfPagesLabel") }}>
      {document ? <SamplePdfPages document={document} page={page} zoom={zoom} view={view} onPageChange={setPage} scrollRef={scrollRef} />
        // oxlint-disable-next-line design-system/no-rebuilt-primitives -- an About-page demo control drawn by the landing CSS, not an app Button
        : failed ? <p role="alert">{t("pdfUnavailable")} <button type="button" className="ui-control kd-button" onClick={() => { setFailed(false); setAttempt(value => value + 1); }}>{t("retry")}</button></p>
        : <p role="status">{t("loadingPdf")}</p>}
    </ScrollPanel>
  </div></TooltipPrimitive.Provider>;
}
