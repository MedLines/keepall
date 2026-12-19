"use client";

import { useMemo } from "react";
import { DEFAULT_SHORTCUTS, shortcutLabel } from "@/domain/keyboard-shortcuts";
import type { SampleImageSpec, SampleItemText } from "@/domain/sample-items";
import type { SampleImageBytes } from "@/persistence/sample-items";
import { useTranslations } from "@/i18n/use-translations";

/** The samples' words in the interface language, ready for `addSampleItems`. */
export function useSampleItemText(): SampleItemText {
  const t = useTranslations("SampleItems");
  return useMemo(() => {
    const shortcuts = { captureShortcut: shortcutLabel(DEFAULT_SHORTCUTS.capture), searchShortcut: shortcutLabel(DEFAULT_SHORTCUTS.search) };
    return {
      collectionName: t("collectionName"),
      welcomeTitle: t("welcomeTitle"),
      welcomeContent: t("welcomeContent", shortcuts),
      checklistTitle: t("checklistTitle"),
      checklistContent: t("checklistContent", { captureShortcut: shortcuts.captureShortcut }),
      localFirstTitle: t("localFirstTitle"),
      indexedDbTitle: t("indexedDbTitle"),
      pkmTitle: t("pkmTitle"),
      libraryImageTitle: t("libraryImageTitle"),
      libraryImageCaption: t("libraryImageCaption"),
      collectionsImageTitle: t("collectionsImageTitle"),
      collectionsImageCaption: t("collectionsImageCaption"),
    };
  }, [t]);
}

/** Reads a sample picture from Keepall's own public folder. */
export async function loadSampleImage(spec: SampleImageSpec): Promise<SampleImageBytes> {
  const response = await fetch(spec.path);
  if (!response.ok) throw new Error(`Sample image ${spec.path} returned ${response.status}`);
  const blob = await response.blob();
  return { bytes: new Uint8Array(await blob.arrayBuffer()), mimeType: blob.type || "image/webp" };
}
