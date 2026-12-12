"use client";

import { useEffect, useRef } from "react";
import { createFileTransfer, UnknownFileSessionError } from "./file-transfer";
import { captureExtensionFiles } from "@/persistence/extension-file-capture";
import { prepareLocalVideo } from "../prepare-local-video";
import { isUuid } from "@/domain/extension-file-capture";
import { CaptureLinkChangedError, getExtensionOrganizationOptions, saveExtensionImage, saveExtensionLink, saveExtensionScreenshot, type ExtensionImageCapture, type ExtensionLinkCapture, type ExtensionScreenshotCapture } from "@/persistence/extension-capture";
import { ITEMS_CHANGED_EVENT } from "../items-events";
// Records which items came from the extension, for the app's analytics. Loads no analytics code.
import { markSavedItems } from "../save-source-hints";
import { getCaptureCollections, moveCaptureToCollection, updateCaptureTag } from "@/persistence/extension-collections";
import { saveExtensionSelection } from "@/persistence/extension-selection";
import { undoExtensionCapture } from "@/persistence/extension-capture-undo";
import { hostAgents } from "./agent-host";
import { AGENT_CHANGES_CHANNEL } from "@/persistence/agent-changes";
import { readAgentReviewOffer } from "../use-agent-review-offer";
import { useTranslations, type Translations } from "@/i18n/use-translations";

type T = Translations<"ExtensionBridge">;

const EXTENSION_ORIGINS = [
  "chrome-extension://flmcadkppebdjebeiiellmeldfbckppo",
  "chrome-extension://ehloefgfecmfjbncknaoleakbnjhkpea",
] as const;

function isExistingLink(value: unknown) {
  if (!value || typeof value !== "object") return false;
  const link = value as Record<string, unknown>;
  return typeof link.id === "string" && typeof link.title === "string" &&
    typeof link.noteContent === "string" && (link.noteFormat === "plain" || link.noteFormat === "markdown") &&
    Array.isArray(link.collectionIds) && link.collectionIds.every((id) => typeof id === "string") &&
    Array.isArray(link.tagIds) && link.tagIds.every((id) => typeof id === "string");
}

function hasValidCaptureNote(input: Record<string, unknown>) {
  return (input.noteContent === undefined || typeof input.noteContent === "string") &&
    (input.noteFormat === undefined || input.noteFormat === "plain" || input.noteFormat === "markdown") &&
    (input.existingLink === undefined || (isExistingLink(input.existingLink) &&
      typeof input.noteContent === "string" && (input.noteFormat === "plain" || input.noteFormat === "markdown")));
}

function isCapture(value: unknown): value is ExtensionLinkCapture {
  if (!value || typeof value !== "object") return false;
  const input = value as Record<string, unknown>;
  return typeof input.captureId === "string" &&
    typeof input.url === "string" &&
    typeof input.title === "string" &&
    hasValidCaptureNote(input) &&
    (input.collectionId === undefined || input.collectionId === null || typeof input.collectionId === "string") &&
    (input.tagIds === undefined || (Array.isArray(input.tagIds) && input.tagIds.every((id) => typeof id === "string"))) &&
    (input.collectionName === undefined || typeof input.collectionName === "string") &&
    (input.tagNames === undefined || (Array.isArray(input.tagNames) && input.tagNames.every((name) => typeof name === "string")));
}

function isImageCapture(value: unknown): value is ExtensionImageCapture {
  if (!value || typeof value !== "object") return false;
  const input = value as Record<string, unknown>;
  return typeof input.captureId === "string" &&
    typeof input.sourcePageUrl === "string" &&
    typeof input.mimeType === "string" &&
    input.bytes instanceof Uint8Array &&
    input.bytes.byteLength <= 20 * 1024 * 1024;
}

function isScreenshotCapture(value: unknown): value is ExtensionScreenshotCapture {
  if (!value || typeof value !== "object") return false;
  const input = value as Record<string, unknown>;
  return typeof input.captureId === "string" && input.captureId.length <= 100 &&
    typeof input.itemId === "string" && typeof input.url === "string" && typeof input.mimeType === "string" &&
    input.bytes instanceof Uint8Array && input.bytes.byteLength <= 20 * 1024 * 1024 &&
    Number.isInteger(input.width) && Number.isInteger(input.height);
}

async function screenshotReply(t: T, value: unknown) {
  if (!isScreenshotCapture(value)) return null;
  try {
    const result = await saveExtensionScreenshot(value);
    window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    return { type: "result", captureId: value.captureId, ...result };
  } catch (error) {
    const text = error instanceof Error ? error.message : "";
    const message = /up to \d+ screenshots/.test(text) ? text
      : error instanceof Error && (error.name === "LinkPreviewStaleError" || text === "Link not found")
        ? t("linkChanged")
        : t("screenshotFailed");
    return { type: "result", captureId: value.captureId, error: message };
  }
}

async function undoCaptureReply(t: T, value: unknown) {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  if (typeof input.captureId !== "string" || input.captureId.length > 100 ||
      typeof input.undoToken !== "string" || input.undoToken.length > 100) return null;
  try {
    const itemId = await undoExtensionCapture(input.undoToken);
    window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    return { type: "result", captureId: input.captureId, itemId, undone: true };
  } catch (error) {
    const message = error instanceof Error && (error.message.includes("Undo has expired") || error.message.includes("changed after saving"))
      ? error.message : t("undoFailed");
    return { type: "result", captureId: input.captureId, error: message };
  }
}

async function captureCollectionsReply(t: T, type: string, value: unknown) {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  if (typeof input.captureId !== "string" || input.captureId.length > 100 ||
      typeof input.itemId !== "string" || input.itemId.length > 100) return null;
  const base = { type: "result", captureId: input.captureId, itemId: input.itemId };
  try {
    if (type === "capture-collections") return { ...base, ...await getCaptureCollections(input.itemId) };
    if (type === "tag-capture") {
      const hasId = typeof input.tagId === "string" && input.tagId.length > 0 && input.tagId.length <= 100;
      const hasName = typeof input.tagName === "string" && input.tagName.trim().length > 0 && input.tagName.length <= 120;
      if (hasId === hasName || (hasName && input.assigned !== true) || typeof input.assigned !== "boolean" ||
          !Array.isArray(input.expectedTagIds) || input.expectedTagIds.length > 1000 ||
          !input.expectedTagIds.every((id) => typeof id === "string" && id.length > 0 && id.length <= 100)) {
        return { ...base, error: t("chooseTag") };
      }
      const result = await updateCaptureTag(input.itemId, {
        tagId: hasId ? input.tagId as string : undefined,
        tagName: hasName ? input.tagName as string : undefined,
        assigned: input.assigned,
        expectedTagIds: input.expectedTagIds,
      });
      if (result.changed) window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
      return { ...base, ...result };
    }
    if ((input.collectionId !== null && (typeof input.collectionId !== "string" || input.collectionId.length > 100)) ||
        (input.collectionName !== undefined && (input.collectionId !== null || typeof input.collectionName !== "string" || !input.collectionName.trim() || input.collectionName.length > 120)) ||
        !Array.isArray(input.expectedCollectionIds) || input.expectedCollectionIds.length > 1 ||
        !input.expectedCollectionIds.every((id) => typeof id === "string" && id.length <= 100)) {
      return { ...base, error: t("chooseCollection") };
    }
    const result = await moveCaptureToCollection(input.itemId, input.collectionId as string | null, input.expectedCollectionIds, input.collectionName as string | undefined);
    if (result.changed) window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    return { ...base, ...result };
  } catch (error) {
    const message = error instanceof Error && (error.message.includes("no longer available") || error.message.includes("changed in Keepall"))
      ? error.message : t("organizeFailed");
    return { ...base, error: message };
  }
}

async function selectionReply(t: T, value: unknown) {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  if (typeof input.captureId !== "string" || typeof input.url !== "string" ||
      typeof input.title !== "string" || typeof input.text !== "string") return null;
  const capture = { captureId: input.captureId, url: input.url, title: input.title, text: input.text };
  try {
    const result = await saveExtensionSelection(capture);
    if (result.created) markSavedItems([result.itemId], "extension");
    if (result.outcome !== "unchanged") window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    return { type: "result", captureId: capture.captureId, ...result };
  } catch (error) {
    const message = error instanceof Error && /too long|note is full|Select some text|cannot be saved/.test(error.message)
      ? error.message : t("selectionFailed");
    return { type: "result", captureId: capture.captureId, error: message };
  }
}

export function ExtensionBridge() {
  const t = useTranslations("ExtensionBridge");
  // The bridge listens for the whole session; a language change must not restart transfers.
  const tRef = useRef(t);
  useEffect(() => { tRef.current = t; }, [t]);

  useEffect(() => {
    if (window.parent === window) return;
    const fileTransfer = createFileTransfer((manifest, bytes, options) => captureExtensionFiles(manifest, bytes, {
      ...options, prepareVideo: prepareLocalVideo,
      onResult(result) {
        options.onResult?.(result);
        if (result.status === "saved") {
          markSavedItems([result.itemId], "extension");
          window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
        }
      },
    }));

    function reply(message: Record<string, unknown>, origin: string) {
      window.parent.postMessage({ channel: "keepall-extension", ...message }, origin);
    }

    async function onMessage(event: MessageEvent) {
      const t = tRef.current;
      if (event.source !== window.parent || !EXTENSION_ORIGINS.some((origin) => origin === event.origin)) return;
      if (event.data?.channel !== "keepall-extension") return;

      if (event.data.type === "file-action") {
        const { requestId, editorId, tabId, operation, payload } = event.data;
        if (!isUuid(requestId) || !isUuid(editorId) || !Number.isSafeInteger(tabId) || tabId < 0) return;
        try {
          const status = fileTransfer.handle(`${event.origin}:${tabId}:${editorId}`, operation, payload);
          reply({ type: "file-result", requestId, success: true, ...status }, event.origin);
        } catch (error) {
          reply({ type: "file-result", requestId, success: false, error: error instanceof Error ? error.message : t("fileActionFailed"),
            ...(error instanceof UnknownFileSessionError ? { reason: "unknown-session" } : {}) }, event.origin);
        }
        return;
      }

      if (event.data.type === "capture-selection") {
        const result = await selectionReply(t, event.data.payload);
        if (result) reply(result, event.origin);
        return;
      }

      if (event.data.type === "capture-collections" || event.data.type === "move-capture" || event.data.type === "tag-capture") {
        const result = await captureCollectionsReply(t, event.data.type, event.data.payload);
        if (result) reply(result, event.origin);
        return;
      }

      if (event.data.type === "capture-screenshot") {
        const result = await screenshotReply(t, event.data.payload);
        if (result) reply(result, event.origin);
        return;
      }

      if (event.data.type === "undo-capture") {
        const result = await undoCaptureReply(t, event.data.payload);
        if (result) reply(result, event.origin);
        return;
      }

      if (event.data.type === "organizations") {
        if (typeof event.data.requestId !== "string" || typeof event.data.url !== "string" || event.data.url.length > 8192) return;
        try {
          const options = await getExtensionOrganizationOptions(event.data.url);
          reply({ type: "organizations", requestId: event.data.requestId, ...options }, event.origin);
        } catch {
          reply({ type: "organizations", requestId: event.data.requestId, error: t("organizationsFailed") }, event.origin);
        }
        return;
      }

      if (event.data.type === "capture-image") {
        if (!isImageCapture(event.data.payload)) return;
        const capture = event.data.payload;
        try {
          const result = await saveExtensionImage(capture);
          if (result.created) {
            markSavedItems([result.itemId], "extension");
            window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
          }
          reply({ type: "result", captureId: capture.captureId, ...result }, event.origin);
        } catch (error) {
          const message = error instanceof Error && (
            error.message.includes("PNG, JPEG") ||
            error.message.includes("20 MiB") ||
            error.message.includes("empty")
          ) ? error.message : t("imageFailed");
          reply({ type: "result", captureId: capture.captureId, error: message }, event.origin);
        }
        return;
      }

      if (event.data.type !== "capture" || !isCapture(event.data.payload)) return;

      const capture = event.data.payload;
      try {
        const result = await saveExtensionLink(capture);
        if (result.created) markSavedItems([result.itemId], "extension");
        window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
        reply({ type: "result", captureId: capture.captureId, ...result }, event.origin);
      } catch (error) {
        const message = error instanceof Error && (error.message.includes("personal note") || error.message.includes("no longer available") || error.message.includes("changed in Keepall") || error.message.includes("local images"))
          ? error.message
          : t("linkFailed");
        reply({ type: "result", captureId: capture.captureId, error: message,
          ...(error instanceof CaptureLinkChangedError ? { reason: "link-changed" } : {}) }, event.origin);
      }
    }

    window.addEventListener("message", onMessage);
    const stopAgentHost = hostAgents();
    // The toolbar icon shows how many items wait for review, so suggestions are noticed without Keepall open.
    let active = true;
    const reportReview = () => void readAgentReviewOffer().then((offer) => {
      if (!active) return;
      for (const origin of EXTENSION_ORIGINS) reply({ type: "agent-review", items: offer?.items ?? 0, agentName: offer?.agentName ?? null }, origin);
    }, () => {});
    const reviewChannel = new BroadcastChannel(AGENT_CHANGES_CHANNEL);
    reviewChannel.onmessage = reportReview;
    reportReview();
    for (const origin of EXTENSION_ORIGINS) reply({ type: "ready", capabilities: ["file-transfer-v1", "link-screenshot-v1", "agent-host-v1"] }, origin);
    return () => { active = false; window.removeEventListener("message", onMessage); fileTransfer.dispose(); stopAgentHost(); reviewChannel.close(); };
  }, []);

  return <main className="sr-only">{t("title")}</main>;
}
