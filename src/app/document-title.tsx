"use client";

import { useLayoutEffect, useRef } from "react";
import { useTranslations, type Translations } from "@/i18n/use-translations";

/** The page's name, then optionally the page it sits in: `["Storage & backups", "Settings"]`. */
export type DocumentTitleParts = readonly [page: string] | readonly [section: string, page: string];

/** "Moodboard · Keepall", "Storage & backups · Settings · Keepall": the distinguishing part first, for narrow tabs. */
export function formatDocumentTitle(t: Translations<"DocumentTitle">, parts: DocumentTitleParts): string {
  return parts.length === 1 ? t("page", { page: parts[0] }) : t("section", { section: parts[0], page: parts[1] });
}

/** Mounted titles, oldest first. The newest one with text names the tab: an item view over the library. */
const mounted: { title: HTMLTitleElement | null }[] = [];
let observer: MutationObserver | null = null;

/**
 * Keeps the newest title first in <head>, where the browser reads it. Next inserts the route's metadata
 * <title> again after a navigation (closing an item view), so it is moved back behind ours whenever <head> changes.
 */
function promote() {
  const title = mounted.findLast((entry) => entry.title)?.title;
  if (!title) return;
  const first = document.head.querySelector("title");
  if (first !== title) document.head.insertBefore(title, first);
}

function register(entry: { title: HTMLTitleElement | null }) {
  mounted.push(entry);
  observer ??= new MutationObserver(promote);
  observer.observe(document.head, { childList: true });
  return () => {
    mounted.splice(mounted.indexOf(entry), 1);
    entry.title?.remove();
    if (mounted.length === 0) { observer?.disconnect(); observer = null; }
    promote();
  };
}

/**
 * Names the browser tab while the calling component is mounted, and gives the tab back on unmount, so the
 * library's title returns when an item view over it closes. Null leaves the tab to the route's metadata title
 * or an older caller's. Client-only: user text from IndexedDB is not known to the server.
 */
export function useDocumentTitle(parts: DocumentTitleParts | null) {
  const t = useTranslations("DocumentTitle");
  const text = parts && parts.every((part) => part.trim()) ? formatDocumentTitle(t, parts) : null;
  // Registered once per caller, so a caller keeps its place when its text changes.
  const ref = useRef<{ title: HTMLTitleElement | null }>({ title: null });

  useLayoutEffect(() => register(ref.current), []);

  useLayoutEffect(() => {
    const entry = ref.current;
    if (text === null) {
      entry.title?.remove();
      entry.title = null;
    } else {
      entry.title ??= document.createElement("title");
      entry.title.textContent = text;
    }
    promote();
  }, [text]);
}
