"use client";

import { useTranslations } from "@/i18n/use-translations";
import { PdfViewerControls, type ViewerControlSize } from "./pdf-viewer-controls";

export function PdfLoadingPaper() {
  const t = useTranslations("DocumentLoadingContent");
  return <div role="status" aria-label={t("loadingPdf")} className="pdf-loading-paper">
    <span className="sr-only">{t("loadingPdfStatus")}</span>
  </div>;
}

export function PdfViewerLoading({ controlSize }: { controlSize?: ViewerControlSize }) {
  const t = useTranslations("DocumentLoadingContent");
  return <section aria-label={t("pdfViewer")} className="media-viewer-frame grid gap-4"><PdfViewerControls controlSize={controlSize} /><PdfLoadingPaper /></section>;
}

export function TextDocumentLoading({ compact = false }: { compact?: boolean }) {
  const t = useTranslations("DocumentLoadingContent");
  return <div role="status" aria-label={compact ? t("loadingPreview") : t("loadingDocument")} className={compact ? "reading-preview-loading" : "document-reading-loading"}>
    <span className="sr-only">{compact ? t("loadingPreviewStatus") : t("loadingDocumentStatus")}</span>
    <div aria-hidden="true" className="document-loading-lines">{Array.from({ length: compact ? 4 : 8 }, (_, index) => <span key={index} />)}</div>
  </div>;
}
