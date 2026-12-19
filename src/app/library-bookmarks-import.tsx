"use client";

import { useRef, useState, type ReactNode } from "react";
import {
  BookmarksHtmlImportInterruptedError,
  BookmarksHtmlParseError,
  importBookmarksHtmlMerge,
  undoBookmarksHtmlImport,
  type BookmarksHtmlImportWrites,
} from "@/persistence/bookmarks-html-import";
import { useTranslations } from "@/i18n/use-translations";
import { dispatchPreviewWelcome, ITEMS_CHANGED_EVENT } from "./items-events";
import { trackEvent } from "./product-analytics";
import { openSaveSourceWindow } from "./save-source-hints";
import { UndoNotice } from "./undo-notice";

type ImportNotice =
  | { kind: "progress"; done: number; total: number; at: number }
  | { kind: "done"; message: string; writes: BookmarksHtmlImportWrites | null; failed: boolean; at: number };

/**
 * Opens the browser's file picker for one bookmarks HTML file. Resolves with the file, or null when the picker
 * reports a cancel; some browsers never report one, so callers must not wait on it before showing anything.
 */
function pickBookmarksFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".html,.htm,text/html";
    input.addEventListener("change", () => resolve(input.files?.[0] ?? null), { once: true });
    input.addEventListener("cancel", () => resolve(null), { once: true });
    input.click();
  });
}

/** The visible count updates at most this often, so a large file does not re-render the library once per bookmark. */
export const PROGRESS_INTERVAL_MS = 250;

/**
 * Which of the sample items' and the bookmarks import's notices the top bar shows: a running import wins, so its
 * progress and Cancel never hide behind a sample notice; otherwise the sample notice, then the import's result.
 */
export function startNotice(sampleNotice: ReactNode, bookmarks: { running: boolean; notice: ReactNode }): ReactNode {
  return (bookmarks.running ? bookmarks.notice : sampleNotice) ?? bookmarks.notice;
}

const hasWrites = (writes: BookmarksHtmlImportWrites) =>
  writes.addedLinkIds.length + writes.createdCollectionIds.length + writes.createdTagIds.length > 0;

/**
 * The empty library's bookmarks import: pick the browser's bookmarks HTML file and import it straight away.
 * An empty library has no link a browser folder could fight over, so the import skips the collection choice the
 * full import dialog asks for; browser folders become collections. Progress, with Cancel, and then the result
 * with Undo use the top bar's notice slot; undo moves the imported links to Trash and deletes the collections and
 * tags the import created. A failure partway stays in the slot until dismissed, with undo for what was written.
 * `onNotice` runs when the import starts to use the slot. Nothing is busy while the file picker is open.
 * While the import runs (`running`), `startNotice` puts its notice ahead of the sample items' one.
 */
export function useLibraryBookmarksImport(onNotice: () => void) {
  const t = useTranslations("StartBookmarksImport");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<ImportNotice | null>(null);
  const pending = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  function finished(message: string, writes: BookmarksHtmlImportWrites | null, failed: boolean) {
    setNotice({ kind: "done", message, writes: writes && hasWrites(writes) ? writes : null, failed, at: Date.now() });
  }

  async function importFile(file: File) {
    const controller = new AbortController();
    abortRef.current = controller;
    const closeSourceWindow = openSaveSourceWindow("import");
    onNotice();
    setNotice({ kind: "progress", done: 0, total: 0, at: Date.now() });
    let shownAt = 0;
    try {
      const summary = await importBookmarksHtmlMerge(await file.text(), {
        collectionPolicy: "keep",
        signal: controller.signal,
        onProgress: (done, total) => {
          const now = Date.now();
          if (done < total && now - shownAt < PROGRESS_INTERVAL_MS) return;
          shownAt = now;
          setNotice((current) => current?.kind === "progress" ? { ...current, done, total } : current);
        },
      });
      trackEvent("import_completed", { kind: "bookmarks", added: summary.added, merged: summary.merged, skipped: summary.skipped, cancelled: Boolean(summary.cancelled) });
      dispatchPreviewWelcome(summary.addedLinkIds);
      if (summary.cancelled) finished(t("cancelled", { added: summary.added }), summary, false);
      else if (summary.added === 0) finished(t("noneFound"), summary, true);
      else finished(summary.skipped > 0 ? t("importedSkipped", { added: summary.added, skipped: summary.skipped }) : t("imported", { added: summary.added }), summary, false);
    } catch (caught) {
      if (caught instanceof BookmarksHtmlImportInterruptedError) finished(t("stopped", { added: caught.summary.added }), caught.summary, true);
      else finished(caught instanceof BookmarksHtmlParseError ? t("notBookmarks") : t("failed"), null, true);
    } finally {
      closeSourceWindow();
      abortRef.current = null;
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    }
  }

  async function start() {
    const file = await pickBookmarksFile();
    // Busy starts only once there is a file: an open or abandoned picker leaves the card as it was.
    if (!file || pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      await importFile(file);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function undo(writes: BookmarksHtmlImportWrites) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      await undoBookmarksHtmlImport(writes);
      setNotice(null);
    } catch {
      finished(t("undoFailed"), writes, true);
    } finally {
      pending.current = false;
      setBusy(false);
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    }
  }

  function noticeElement(current: ImportNotice) {
    if (current.kind === "progress") {
      return <UndoNotice
        key={`bookmarks:${current.at}`}
        message={current.total ? t("progress", { done: current.done, total: current.total }) : t("reading")}
        announcement={t("reading")}
        actionText={t("cancel")}
        undoLabel={t("cancelLabel")}
        dismissLabel={t("dismiss")}
        busy={false}
        progress={current.total ? current.done / current.total : 0}
        onUndo={() => abortRef.current?.abort()}
        onDismiss={() => setNotice(null)}
      />;
    }
    const { writes } = current;
    return <UndoNotice
      key={`bookmarks:${current.at}`}
      message={current.message}
      undoLabel={t("undo")}
      dismissLabel={t("dismiss")}
      busy={busy}
      paused={current.failed}
      onUndo={writes ? () => void undo(writes) : undefined}
      onDismiss={() => setNotice(null)}
    />;
  }

  return {
    busy,
    running: notice?.kind === "progress",
    start: () => void start(),
    clearNotice: () => { if (notice?.kind !== "progress") setNotice(null); },
    notice: notice ? noticeElement(notice) : null,
  };
}
