"use client";

import { useMemo } from "react";
import { itemListTitleData, type Item, type ItemTitle } from "@/domain/item";
import { itemActionLabel } from "@/domain/item-label";
import { useTranslations, type Translations } from "@/i18n/use-translations";

export function itemTitleText(t: Translations<"ItemTitles">, title: ItemTitle): string {
  return "text" in title ? title.text : t(`untitled.${title.untitled}`);
}

/** Item titles for display, naming untitled items in the interface language. */
export function useItemTitles() {
  const t = useTranslations("ItemTitles");
  return useMemo(() => ({
    text: (title: ItemTitle) => itemTitleText(t, title),
    /** The title cards and lists show (`itemListTitle` in English). */
    listTitle: (item: Item) => itemTitleText(t, itemListTitleData(item)),
    /** A bounded reference to the item for dialogs and notices. */
    actionLabel: (item: Item) => itemTitleText(t, itemActionLabel(item)),
  }), [t]);
}
