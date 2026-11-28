"use client";

import { useEffect, useRef, useState } from "react";
import { ArticleValidationError, isArticleCaptureCode, parseCapturedArticle } from "@/domain/article";
import type { LinkItem } from "@/domain/link";
import { saveLinkArticle } from "@/persistence/articles";
import { useTranslations } from "@/i18n/use-translations";
import { useItemErrorMessage } from "./item-error-message";

/** The coded failure /api/article returned, or a generic one when the service sent none. */
function captureFailure(body: unknown): ArticleValidationError {
  const code = body && typeof body === "object" && "code" in body ? body.code : undefined;
  const message = body && typeof body === "object" && "error" in body && typeof body.error === "string" ? body.error : undefined;
  return isArticleCaptureCode(code) && message
    ? new ArticleValidationError(code, message)
    : new ArticleValidationError("service-unavailable", "The article service is unavailable. Try again later.");
}

export function useArticleCapture(link: Pick<LinkItem, "id" | "url"> | null, onSaved?: (link: LinkItem) => void, disabled = false) {
  const key = link ? `${link.id}:${link.url}` : "";
  const [state, setState] = useState({ key, saving: false, error: null as string | null, saved: false });
  const request = useRef<AbortController | null>(null);
  const t = useTranslations("ItemErrors");
  const itemError = useItemErrorMessage();
  useEffect(() => () => { request.current?.abort(); request.current = null; }, [key]);

  async function capture() {
    if (!link || request.current || disabled) return;
    const controller = new AbortController();
    request.current = controller;
    setState({ key, saving: true, error: null, saved: false });
    try {
      const response = await fetch("/api/article", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: link.url }), signal: controller.signal });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) throw captureFailure(body);
      const article = parseCapturedArticle(body);
      controller.signal.throwIfAborted();
      const updated = await saveLinkArticle(link.id, link.url, article);
      if (!controller.signal.aborted) {
        onSaved?.(updated);
        setState({ key, saving: false, error: null, saved: true });
      }
    } catch (caught) {
      if (!controller.signal.aborted) setState({ key, saving: false, saved: false,
        error: caught instanceof ArticleValidationError ? itemError(caught) : t("article.failed") });
    } finally {
      if (request.current === controller) request.current = null;
    }
  }

  return { ...(state.key === key ? state : { saving: false, error: null, saved: false }), capture };
}
