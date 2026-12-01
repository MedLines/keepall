"use client";

import { useState } from "react";
import { useTranslations } from "@/i18n/use-translations";
import { NoteCompareButton } from "@/app/note-diff-view";

/**
 * The agent review's Compare button (agent-review-panel.tsx) for a note an agent appended to: the real
 * NoteCompareButton, which opens NoteDiffView, the app's wide compare view built from the Dialog parts. Leave out
 * and Include work as they do in the review; the note is invented.
 */
export function NoteCompareDemo() {
  const t = useTranslations("SiteDesign");
  const [included, setIncluded] = useState(true);
  const before = t("dialog.noteBefore");
  return (
    <NoteCompareButton title={t("dialog.noteTitle")} before={before} after={`${before}\n\n${t("dialog.noteAdded")}`} format="markdown"
      included={included} onIncludedChange={setIncluded} />
  );
}
