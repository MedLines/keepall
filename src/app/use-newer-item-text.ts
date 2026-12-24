import { useState } from "react";
import { joinNoteVersions, type NoteText } from "@/domain/note";
import type { ItemText, NewerItemText } from "@/domain/item-text";
import { isolate } from "@/i18n/bidi";
import { useTranslations } from "@/i18n/use-translations";

/** Below the draft goes the newer text; an empty draft is just replaced by it. */
export function withNewerText(mine: string, newer: string): string {
  return mine.trim() ? joinNoteVersions(mine, newer) : newer;
}

/** A plain draft survives as Markdown, but Markdown saved as plain loses its headings and checklists. */
export function withNewerNotes(mine: Required<NoteText>, newer: Required<NoteText>): Required<NoteText> {
  return { content: withNewerText(mine.content, newer.content), format: newer.format === "markdown" ? "markdown" : mine.format };
}

/**
 * What an item's editor does about text that changed elsewhere while it was open. `conflict` holds the stored fields
 * the last save would have replaced, so it wrote nothing. Newer notes and file text stop every save until they are
 * added below the draft; a newer title or address is shown under its field, and the next save may then replace it.
 */
export function useNewerItemText(initial: ItemText, conflict: NewerItemText | null, error: string | null) {
  const t = useTranslations("ItemEditDialog");
  const [base, setBase] = useState(initial);
  const [added, setAdded] = useState<NewerItemText | null>(null);
  const unresolved = conflict !== null && conflict !== added && (conflict.notes !== undefined || conflict.content !== undefined);
  const fieldsChanged = conflict?.title !== undefined || conflict?.url !== undefined;
  const newerHint = (value: string | undefined) => value === undefined ? undefined : t("newerVersion", { value: isolate(value) });
  return {
    /** The newer text still to be added below the draft. */
    unresolved: unresolved ? conflict : null,
    message: unresolved ? t("itemChangedElsewhere") : fieldsChanged ? t("fieldsChangedElsewhere") : error,
    status: added && !unresolved && !error ? t("newerTextAdded") : null,
    addLabel: t("addNewerText"),
    titleHint: newerHint(conflict?.title),
    urlHint: newerHint(conflict?.url),
    /** Call once the newer text is in the draft: the next save may replace it. */
    markAdded(newer: NewerItemText) {
      setBase((current) => ({ ...current, ...(newer.notes ? { notes: newer.notes } : {}), ...(newer.content !== undefined ? { content: newer.content } : {}) }));
      setAdded(newer);
    },
    /** The stored text the next save may replace. */
    takeBase(): ItemText {
      // The message asks for the newer text first, so a newer title isn't taken as seen until that is done.
      if (unresolved) return base;
      const next = { ...base, ...(conflict?.title !== undefined ? { title: conflict.title } : {}), ...(conflict?.url !== undefined ? { url: conflict.url } : {}) };
      setBase(next);
      return next;
    },
  };
}
