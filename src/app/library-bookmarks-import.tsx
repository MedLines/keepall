"use client";

import { useRef, useState } from "react";
import { BookmarksHtmlParseError, importBookmarksHtmlMerge } from "@/persistence/bookmarks-html-import";
import { deleteItem } from "@/persistence/items";
import { useTranslations } from "@/i18n/use-translations";
import { dispatchPreviewWelcome, ITEMS_CHANGED_EVENT } from "./items-events";
import { trackEvent } from "./product-analytics";
import { openSaveSourceWindow } from "./save-source-hints";
import { UndoNotice } from "./undo-notice";

type ImportNotice = { added: number; skipped: number; ids: string[]; at: number };

/** Opens the browser's file picker for one bookmarks HTML file; resolves with null when it closes without one. */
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

/**
 * The empty library's bookmarks import: pick the browser's bookmarks HTML file and import it straight away.
 * An empty library has no link a browser folder could fight over, so the import skips the collection choice the
 * full import dialog asks for; browser folders become collections. The result is an undo offer for the top bar's
 * notice slot, and undo moves the imported links to Trash. `onNotice` runs when a new offer appears.
 */
export function useLibraryBookmarksImport(onNotice: () => void) {
  const t = useTranslations("StartBookmarksImport");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<ImportNotice | null>(null);
  const pending = useRef(false);

  async function run(action: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError(null);
    try {
      await action();
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function start() {
    return run(async () => {
      const file = await pickBookmarksFile();
      if (!file) return;
      const closeSourceWindow = openSaveSourceWindow("import");
      try {
        const summary = await importBookmarksHtmlMerge(await file.text(), { collectionPolicy: "keep" });
        trackEvent("import_completed", { kind: "bookmarks", added: summary.added, merged: summary.merged, skipped: summary.skipped, cancelled: false });
        window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
        dispatchPreviewWelcome(summary.addedLinkIds);
        if (summary.added === 0) {
          setError(t("noneFound"));
          return;
        }
        onNotice();
        setNotice({ added: summary.added, skipped: summary.skipped, ids: summary.addedLinkIds, at: Date.now() });
      } catch (caught) {
        setError(caught instanceof BookmarksHtmlParseError ? t("notBookmarks") : t("failed"));
      } finally {
        closeSourceWindow();
      }
    });
  }

  function undo(ids: string[]) {
    return run(async () => {
      try {
        for (const id of ids) await deleteItem(id);
        setNotice(null);
      } catch {
        setError(t("undoFailed"));
      } finally {
        window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
      }
    });
  }

  return {
    busy,
    error,
    start: () => void start(),
    clearNotice: () => setNotice(null),
    notice: notice ? <UndoNotice
      key={`bookmarks:${notice.at}`}
      message={notice.skipped > 0 ? t("importedSkipped", { added: notice.added, skipped: notice.skipped }) : t("imported", { added: notice.added })}
      undoLabel={t("undo")}
      dismissLabel={t("dismiss")}
      busy={busy}
      paused={error !== null}
      onUndo={() => void undo(notice.ids)}
      onDismiss={() => setNotice(null)}
    /> : null,
  };
}
