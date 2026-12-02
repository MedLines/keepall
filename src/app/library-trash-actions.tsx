"use client";

import { useTranslations } from "@/i18n/use-translations";
import { useRef, useState, type RefObject } from "react";
import type { Item } from "@/domain/item";
import { emptyTrash, permanentlyDeleteItem, restoreItem, restoreItems } from "@/persistence/items";
import { ConfirmDialog } from "@/components/ui/composed/confirm-dialog";
import { ITEMS_CHANGED_EVENT } from "./items-events";
import { useItemTitles } from "./use-item-titles";
import { isolate } from "@/i18n/bidi";

type Confirmation = { kind: "item"; item: Item } | { kind: "all" | "selected"; ids: string[]; hiddenCount: number };

export function useLibraryTrashActions(heading: RefObject<HTMLHeadingElement | null>, onItemsRemoved?: (ids: string[]) => void) {
  const titles = useItemTitles();
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const t = useTranslations("TrashActions");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const pending = useRef(false);

  async function run(action: () => Promise<void | string[]>, message: string | ((ids: string[]) => string), ids: string[]) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError(null);
    try {
      const changedIds = await action() ?? ids;
      onItemsRemoved?.(changedIds);
      setConfirmation(null);
      setNotice(typeof message === "function" ? message(changedIds) : message);
      heading.current?.focus();
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    } catch {
      setError(t("actionFailed"));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function request(next: Confirmation) {
    setError(null);
    setConfirmation(next);
  }

  const all = confirmation?.kind === "all";
  return {
    busy,
    confirming: confirmation !== null,
    error: confirmation ? null : error,
    notice,
    restore: (item: Item) => void run(() => restoreItem(item.id), t("restored", { label: titles.actionLabel(item) }), [item.id]),
    restoreSelected: (ids: string[]) => {
      const requestedIds = [...new Set(ids)];
      if (!requestedIds.length) return;
      void run(() => restoreItems(requestedIds), (restoredIds) => restoredIds.length
        ? t("restoredCount", { count: restoredIds.length })
        : t("noneRestored"), requestedIds);
    },
    requestDelete: (item: Item) => request({ kind: "item", item }),
    requestEmpty: (items: Item[]) => request({ kind: "all", ids: items.map((item) => item.id), hiddenCount: 0 }),
    requestDeleteSelected: (ids: string[], hiddenCount = 0) => { if (ids.length) request({ kind: "selected", ids: [...new Set(ids)], hiddenCount }); },
    dialog: <ConfirmDialog
      open={confirmation !== null}
      title={all ? t("emptyTitle") : confirmation?.kind === "selected" ? t("deleteSelectedTitle") : t("deleteItemTitle")}
      description={confirmation?.kind === "all"
        ? t("emptyDescription", { count: confirmation.ids.length })
        : confirmation?.kind === "selected" ? confirmation.hiddenCount > 0
          ? t("deleteSelectedHiddenDescription", { count: confirmation.ids.length, hidden: confirmation.hiddenCount })
          : t("deleteSelectedDescription", { count: confirmation.ids.length })
        : confirmation?.kind === "item" ? t("deleteItemDescription", { label: isolate(titles.actionLabel(confirmation.item)) }) : ""}
      confirmLabel={all ? t("emptyTrash") : t("deletePermanently")}
      pendingLabel={t("deleting")} busy={busy} error={error}
      onConfirm={() => {
        if (confirmation?.kind === "item") void run(() => permanentlyDeleteItem(confirmation.item.id), t("itemDeleted"), [confirmation.item.id]);
        else if (confirmation) void run(() => emptyTrash(confirmation.ids), all ? t("trashEmptied") : t("selectedDeleted"), confirmation.ids);
      }}
      onOpenChange={(open) => { if (!open) { setConfirmation(null); setError(null); } }}
    />,
  };
}
