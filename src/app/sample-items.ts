"use client";

import { useMemo } from "react";
import { DEFAULT_SHORTCUTS, shortcutLabel } from "@/domain/keyboard-shortcuts";
import type { SampleItemText } from "@/domain/sample-items";
import type { SampleFile } from "@/persistence/sample-items";
import { useTranslations } from "@/i18n/use-translations";

/** The samples' words in the interface language, ready for `addSampleItems`. */
export function useSampleItemText(): SampleItemText {
  const t = useTranslations("SampleItems");
  return useMemo(() => {
    const captureShortcut = shortcutLabel(DEFAULT_SHORTCUTS.capture);
    return {
      collectionName: t("collectionName"),
      welcomeTitle: t("welcomeTitle"),
      welcomeContent: t("welcomeContent", { captureShortcut, searchShortcut: shortcutLabel(DEFAULT_SHORTCUTS.search) }),
      checklistTitle: t("checklistTitle"),
      checklistContent: t("checklistContent", { captureShortcut }),
      greatWaveTitle: t("greatWaveTitle"),
      bauhausTitle: t("bauhausTitle"),
      fallingwaterTitle: t("fallingwaterTitle"),
      coastTitle: t("coastTitle"),
      landscapeTitle: t("landscapeTitle"),
      abstractTitle: t("abstractTitle"),
      imageCaption: t("imageCaption"),
      videoTitle: t("videoTitle"),
      videoNote: t("videoNote"),
      pdfTitle: t("pdfTitle"),
      pdfNote: t("pdfNote"),
    };
  }, [t]);
}

/** Reads a sample file from Keepall's own public folder. */
export async function loadSampleFile(path: string): Promise<SampleFile> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Sample file ${path} returned ${response.status}`);
  const blob = await response.blob();
  return { bytes: new Uint8Array(await blob.arrayBuffer()), mimeType: blob.type };
}
