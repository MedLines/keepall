"use client";

import { useEffect, useState } from "react";
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from "pdfjs-dist";
import type { DocumentItem, DocumentValidationError } from "@/domain/document";
import { getDocumentOriginal } from "@/persistence/documents";
import { openPdf, pdfError } from "@/persistence/pdf-document";
import { useTranslations } from "@/i18n/use-translations";
import { useItemErrorMessage } from "./item-error-message";

type State = { key: string } & (
  | { status: "loading" }
  /** `error` is null when the saved original is missing. */
  | { status: "error"; error: DocumentValidationError | null }
  | { status: "ready"; document: PDFDocumentProxy; noText: boolean }
);

export function usePdfDocument(item: DocumentItem) {
  const [attempt, setAttempt] = useState(0);
  const key = `${item.id}:${item.assetId}:${attempt}`;
  const [state, setState] = useState<State>({ key: "", status: "loading" });
  const t = useTranslations("ItemErrors");
  const itemError = useItemErrorMessage();
  useEffect(() => {
    let active = true;
    let task: PDFDocumentLoadingTask | undefined;
    void getDocumentOriginal(item.id).then(async original => {
      if (!active) return;
      if (!original || original.id !== item.assetId) {
        setState({ key, status: "error", error: null });
        return;
      }
      task = await openPdf(original.bytes);
      if (!active) { await task.destroy(); return; }
      const document = await task.promise;
      if (active) setState({ key, status: "ready", document, noText: original.pdfText === "" });
    }).catch(error => {
      if (active) setState({ key, status: "error", error: pdfError(error) });
    });
    return () => { active = false; void task?.destroy().catch(() => {}); };
  }, [item.id, item.assetId, key]);
  const current = state.key === key ? state : { key, status: "loading" as const };
  return {
    state: current.status === "error"
      ? { key: current.key, status: "error" as const, message: current.error ? itemError(current.error) : t("document.viewer-original-missing") }
      : current,
    retry: () => setAttempt(value => value + 1),
  };
}
