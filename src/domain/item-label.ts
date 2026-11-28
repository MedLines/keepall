import { noteCardText } from "./card-display";
import type { Item, ItemTitle } from "./item";
import { parseNoteImageLine } from "./note";

const LABEL_LENGTH = 64;
const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

function firstLine(text: string): string {
  return text.split(/[\r\n\u2028\u2029]/).find((line) => line.trim())?.trim() ?? "";
}

function contentLabel(content: string, format?: "markdown"): string {
  const line = content.split(/[\r\n\u2028\u2029]/).find((line) => line.trim() && !parseNoteImageLine(line))?.trim() ?? "";
  if (format !== "markdown") return line;
  if (/^(?:```|~~~)|^(?:[-*_]\s*){3,}$|^#{1,6}$/.test(line)) return "";
  return noteCardText({
    content: line.replace(/^(?:>\s*)+/, "").replace(/\s+#+\s*$/, ""),
    format,
  });
}

function hostLabel(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return firstLine(url);
  }
}

function fallbackLabel(item: Item): string {
  switch (item.type) {
    case "note": return contentLabel(item.content, item.format);
    case "image": return contentLabel(item.caption, item.captionFormat) || hostLabel(item.sourceUrl);
    case "link": return firstLine(item.previewTitle) || hostLabel(item.url);
    case "document": return item.sourceFileName;
    case "video": return "";
  }
}

/**
 * A bounded item reference for actions, independent of the complete reading title, or
 * `untitled` with the item's type when there is nothing to show.
 */
export function itemActionLabel(item: Item): ItemTitle {
  const label = firstLine(item.title) || fallbackLabel(item);
  return label ? { text: boundedLabel(label) } : { untitled: item.type };
}

function boundedLabel(text: string): string {
  const label = text.replace(/\s+/g, " ");
  const characters: string[] = [];
  for (const { segment } of graphemes.segment(label)) {
    if (characters.length === LABEL_LENGTH) {
      const prefix = characters.slice(0, LABEL_LENGTH - 1).join("");
      const boundary = characters.slice(0, LABEL_LENGTH - 1).lastIndexOf(" ");
      return `${(boundary > 40 ? characters.slice(0, boundary).join("") : prefix).trimEnd()}…`;
    }
    characters.push(segment);
  }
  return label;
}
