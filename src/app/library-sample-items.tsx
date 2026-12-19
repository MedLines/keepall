"use client";

import { useRef, useState } from "react";
import { addSampleItems, removeSampleItems } from "@/persistence/sample-items";
import { useTranslations } from "@/i18n/use-translations";
import { ITEMS_CHANGED_EVENT } from "./items-events";
import { trackEvent } from "./product-analytics";
import { loadSampleFile, useSampleItemText } from "./sample-items";
import { UndoNotice } from "./undo-notice";

type SampleNotice =
  | { kind: "added" | "removed"; count: number; at: number }
  | { kind: "error"; message: string; at: number };

/**
 * Adding and removing the library's sample items. Each action leaves a notice for the top bar's notice slot: an
 * undo offer (undo after adding removes the samples, undo after removing brings them back from Trash), or a
 * failure that stays until dismissed. `onNotice` runs when a new offer replaces whatever the slot showed, so the
 * library can withdraw an older Trash undo; an action that changed nothing leaves the slot alone.
 */
export function useLibrarySampleItems(onNotice: () => void) {
  const t = useTranslations("SampleItems");
  const text = useSampleItemText();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<SampleNotice | null>(null);
  const pending = useRef(false);

  async function run(action: () => Promise<{ kind: "added" | "removed"; count: number }>, failure: string) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      const next = await action();
      if (next.count === 0) return;
      onNotice();
      setNotice({ ...next, at: Date.now() });
    } catch {
      onNotice();
      setNotice({ kind: "error", message: failure, at: Date.now() });
    } finally {
      pending.current = false;
      setBusy(false);
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    }
  }

  function add(fromButton: boolean) {
    return run(async () => {
      const result = await addSampleItems(text, loadSampleFile);
      // Samples are not saves: they get their own event, and the save count leaves them out.
      if (fromButton) trackEvent("sample_items_added", { count: result.created });
      return { kind: "added", count: result.created + result.restored };
    }, t("addFailed"));
  }

  function remove() {
    return run(async () => ({ kind: "removed", count: (await removeSampleItems()).length }), t("removeFailed"));
  }

  function noticeElement(current: SampleNotice) {
    if (current.kind === "error") {
      return <UndoNotice key={`samples:${current.at}`} message={current.message} dismissLabel={t("dismiss")} busy={busy} paused onDismiss={() => setNotice(null)} />;
    }
    return <UndoNotice
      key={`samples:${current.at}`}
      message={t(current.kind, { count: current.count })}
      undoLabel={current.kind === "added" ? t("undoAdd") : t("undoRemove")}
      dismissLabel={t("dismiss")}
      busy={busy}
      onUndo={() => void (current.kind === "added" ? remove() : add(false))}
      onDismiss={() => setNotice(null)}
    />;
  }

  return {
    busy,
    add: () => void add(true),
    remove: () => void remove(),
    clearNotice: () => setNotice(null),
    notice: notice ? noticeElement(notice) : null,
  };
}
