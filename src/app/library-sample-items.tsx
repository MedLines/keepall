"use client";

import { useRef, useState } from "react";
import { addSampleItems, removeSampleItems } from "@/persistence/sample-items";
import { useTranslations } from "@/i18n/use-translations";
import { ITEMS_CHANGED_EVENT } from "./items-events";
import { trackEvent } from "./product-analytics";
import { loadSampleImage, useSampleItemText } from "./sample-items";
import { UndoNotice } from "./undo-notice";

type SampleNotice = { kind: "added" | "removed"; count: number; at: number };

/**
 * Adding and removing the library's sample items. Each action leaves an undo offer for the top bar's notice
 * slot: undo after adding removes the samples, undo after removing brings them back from Trash.
 * `onNotice` runs when a new offer appears, so the library can withdraw an older Trash undo.
 */
export function useLibrarySampleItems(onNotice: () => void) {
  const t = useTranslations("SampleItems");
  const text = useSampleItemText();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<SampleNotice | null>(null);
  const pending = useRef(false);

  async function run(action: () => Promise<Omit<SampleNotice, "at">>, failure: string) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError(null);
    try {
      const next = await action();
      onNotice();
      setNotice(next.count > 0 ? { ...next, at: Date.now() } : null);
    } catch {
      setError(failure);
    } finally {
      pending.current = false;
      setBusy(false);
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    }
  }

  function add(fromButton: boolean) {
    return run(async () => {
      const result = await addSampleItems(text, loadSampleImage);
      // Samples are not saves: they get their own event, and the save count leaves them out.
      if (fromButton) trackEvent("sample_items_added", { count: result.created });
      return { kind: "added", count: result.ids.length };
    }, t("addFailed"));
  }

  function remove() {
    return run(async () => ({ kind: "removed", count: (await removeSampleItems(text.collectionName)).length }), t("removeFailed"));
  }

  return {
    busy,
    error,
    add: () => void add(true),
    remove: () => void remove(),
    clearNotice: () => setNotice(null),
    notice: notice ? <UndoNotice
      key={`samples:${notice.at}`}
      message={t(notice.kind, { count: notice.count })}
      undoLabel={notice.kind === "added" ? t("undoAdd") : t("undoRemove")}
      dismissLabel={t("dismiss")}
      busy={busy}
      paused={error !== null}
      onUndo={() => void (notice.kind === "added" ? remove() : add(false))}
      onDismiss={() => setNotice(null)}
    /> : null,
  };
}
