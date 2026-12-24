import { sameNoteText, type NoteText } from "./note";

/** The text an item's editor changes, as it was read. A field the item has no editor for is left out. */
export type ItemText = {
  title: string;
  /** A link's address, or an image's source. */
  url?: string;
  notes: Required<NoteText>;
  /** A text document's own text. */
  content?: string;
};

/** The stored fields that would be lost by a save: both the editor and someone else changed them. */
export type NewerItemText = Partial<ItemText>;

/** A save would replace text that is newer than the text its editor started from; nothing was written. */
export class ItemConflictError extends Error {
  constructor(readonly newer: NewerItemText) {
    super("This item changed since it was read");
    this.name = "ItemConflictError";
  }
}

type EditedFields =
  | { type: "image"; title?: string; sourceUrl?: string; caption?: string; captionFormat?: "plain" | "markdown" }
  | { type: "link" | "video" | "document"; title?: string; url?: string; noteContent?: string; noteFormat?: "plain" | "markdown" };

export function itemText(item: EditedFields, content?: string): ItemText {
  const [url, notes, format] = item.type === "image" ? [item.sourceUrl ?? "", item.caption, item.captionFormat] : [item.url, item.noteContent, item.noteFormat];
  return {
    title: item.title ?? "",
    ...(url !== undefined ? { url } : {}),
    notes: { content: notes ?? "", format: format === "markdown" ? "markdown" : "plain" },
    ...(content !== undefined ? { content } : {}),
  };
}

const sameLine = (a: string, b: string) => a.trim() === b.trim();
const sameText = (a: string, b: string) => a.replaceAll("\r\n", "\n") === b.replaceAll("\r\n", "\n");
// Saving trims notes, and a format means nothing without text.
const sameNotes = (a: NoteText, b: NoteText) => {
  const [left, right] = [a.content.trim(), b.content.trim()];
  return (!left && !right) || sameNoteText({ content: left, format: a.format }, { content: right, format: b.format });
};

/**
 * What to save when an editor that started from `base` ends with `mine` while `stored` may have changed: each field
 * takes the side that changed it. Throws an ItemConflictError when both did and the stored one has text to lose.
 */
export function mergeItemText(base: ItemText, mine: ItemText, stored: ItemText): ItemText {
  const newer: NewerItemText = {};
  const isBlank = (value: string) => !value.trim();
  const merged: ItemText = {
    title: mergeField([base.title, mine.title, stored.title], sameLine, isBlank, (title) => { newer.title = title; }) ?? "",
    url: mergeField([base.url, mine.url, stored.url], sameLine, isBlank, (url) => { newer.url = url; }),
    notes: mergeField([base.notes, mine.notes, stored.notes], sameNotes, (notes) => isBlank(notes.content), (notes) => { newer.notes = notes; }) ?? mine.notes,
    content: mergeField([base.content, mine.content, stored.content], sameText, isBlank, (content) => { newer.content = content; }),
  };
  if (Object.keys(newer).length) throw new ItemConflictError(newer);
  return merged;
}

function mergeField<Value>(
  [from, own, now]: [Value | undefined, Value | undefined, Value | undefined],
  same: (a: Value, b: Value) => boolean, isEmpty: (value: Value) => boolean, onLoss: (now: Value) => void,
): Value | undefined {
  if (from === undefined || own === undefined || now === undefined) return own;
  if (same(own, from)) return now;
  if (!same(now, from) && !same(now, own) && !isEmpty(now)) onLoss(now);
  return own;
}
