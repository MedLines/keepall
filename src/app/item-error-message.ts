"use client";

import { useCallback } from "react";
import { ArticleValidationError, isArticleCaptureCode } from "@/domain/article";
import { CollectionValidationError } from "@/domain/collection";
import { DocumentValidationError, MAX_PDF_PAGES } from "@/domain/document";
import { ImageValidationError } from "@/domain/image";
import { ImageAnalysisError } from "@/domain/image-analysis";
import { TagValidationError } from "@/domain/tag";
import { VideoValidationError } from "@/domain/video";
import type { FileImportFailure } from "@/persistence/file-import";
import { UnsortedReviewError } from "@/persistence/unsorted-review";
import { useTranslations, type Translations } from "@/i18n/use-translations";

/** Coded item errors raised in src/domain and src/persistence that the interface shows to people. */
export type ItemError =
  | ImageValidationError | DocumentValidationError | VideoValidationError | TagValidationError
  | CollectionValidationError | ArticleValidationError | UnsortedReviewError | ImageAnalysisError;

export function isItemError(error: unknown): error is ItemError {
  return error instanceof ImageValidationError || error instanceof DocumentValidationError ||
    error instanceof VideoValidationError || error instanceof TagValidationError ||
    error instanceof CollectionValidationError || error instanceof ArticleValidationError ||
    error instanceof UnsortedReviewError || error instanceof ImageAnalysisError;
}

export function itemErrorMessage(t: Translations<"ItemErrors">, error: ItemError): string {
  if (error instanceof ImageValidationError) return t(`image.${error.code}`);
  if (error instanceof DocumentValidationError) {
    return error.code === "pdf-too-many-pages" ? t("document.pdf-too-many-pages", { max: MAX_PDF_PAGES }) : t(`document.${error.code}`);
  }
  if (error instanceof VideoValidationError) return t(`video.${error.code}`);
  if (error instanceof TagValidationError) return t(`tag.${error.code}`);
  if (error instanceof CollectionValidationError) return t(`collection.${error.code}`);
  if (error instanceof ArticleValidationError) {
    return isArticleCaptureCode(error.code) ? t(`articleCapture.${error.code}`) : t(`article.${error.code}`);
  }
  if (error instanceof UnsortedReviewError) return t(`unsortedReview.${error.code}`);
  return t(`imageAnalysis.${error.code}`);
}

export function fileImportFailureMessage(t: Translations<"ItemErrors">, failure: FileImportFailure): string {
  return failure.reason === "invalid" ? itemErrorMessage(t, failure.error) : t(`fileImport.${failure.reason}`);
}

/** `itemErrorMessage` bound to the interface language. */
export function useItemErrorMessage(): (error: ItemError) => string {
  const t = useTranslations("ItemErrors");
  return useCallback((error: ItemError) => itemErrorMessage(t, error), [t]);
}
