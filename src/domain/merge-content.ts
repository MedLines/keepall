import type { SavedArticle } from "./article";
import type { ImageAnalysis } from "./image-analysis";
import { joinNoteVersions } from "./note";

/**
 * Pure rules for merging what two copies of one item hold. "Newer" is the side with the later `updatedAt`. That
 * date also moves when a preview is fetched again, so the newer side never erases content only the older side has.
 */

/** Text a person wrote: a note, a caption, or the note on a link, video or document. */
export type WrittenText = { text?: string; format?: "plain" | "markdown" };

const WORD = /[\p{L}\p{N}]/u;

function charBefore(text: string, index: number): string {
  return [...text.slice(Math.max(0, index - 2), index)].at(-1) ?? "";
}

function charAt(text: string, index: number): string {
  const code = text.codePointAt(index);
  return code === undefined ? "" : String.fromCodePoint(code);
}

/** Whether `part` appears in `whole` without cutting a word: "art" is not in "start". */
function includesWhole(whole: string, part: string): boolean {
  for (let at = whole.indexOf(part); at >= 0; at = whole.indexOf(part, at + 1)) {
    const end = at + part.length;
    const cutsStart = WORD.test(charAt(part, 0)) && WORD.test(charBefore(whole, at));
    const cutsEnd = WORD.test(charBefore(part, part.length)) && WORD.test(charAt(whole, end));
    if (!cutsStart && !cutsEnd) return true;
  }
  return false;
}

const VERSION_BREAK = joinNoteVersions("", "");

/** Whether `whole` holds everything `part` says, also when earlier merges joined the same versions in another order. */
function coversText(whole: string, part: string): boolean {
  if (includesWhole(whole, part)) return true;
  const versions = (text: string) => text.split(VERSION_BREAK).map((version) => version.trim()).filter(Boolean);
  const held = new Set(versions(whole));
  return versions(part).every((version) => held.has(version));
}

/**
 * The text that keeps what both sides wrote. Returns `newer` or `older` itself when one holds all of the other, so
 * an empty text never wins and merging again changes nothing. Otherwise the older text goes under the newer one.
 * `comparable` maps a text to the form used for comparing, for text whose image IDs differ between libraries.
 */
export function mergeWrittenText(
  newer: WrittenText,
  older: WrittenText,
  comparable: (text: string) => string = (text) => text,
): WrittenText {
  const normalize = (text = "") => comparable(text).replaceAll("\r\n", "\n").trim();
  const newerText = normalize(newer.text);
  const olderText = normalize(older.text);
  if (!olderText) return newer;
  if (!newerText) return older;
  if (coversText(newerText, olderText)) return newer;
  if (coversText(olderText, newerText)) return older;
  return {
    text: joinNoteVersions(newer.text ?? "", older.text ?? ""),
    ...(newer.format === "markdown" || older.format === "markdown" ? { format: "markdown" as const } : {}),
  };
}

/** The saved article to keep: the only one, or the one captured last. The newer side wins a tie. */
export function mergeArticle(newer: SavedArticle | undefined, older: SavedArticle | undefined): SavedArticle | undefined {
  if (!newer || !older) return newer ?? older;
  return older.capturedAt > newer.capturedAt ? older : newer;
}

/** The newer side's images in its order, then the images only the older side has. `keyOf` names an image's contents. */
export function mergeGallery(newer: readonly string[], older: readonly string[], keyOf: (assetId: string) => string): string[] {
  const held = new Set(newer.map(keyOf));
  return [...newer, ...older.filter((assetId) => !held.has(keyOf(assetId)))];
}

/** Palettes and recognized text for the images in `assetIds`, matched by contents. The newer side wins each field. */
export function mergeImageAnalysis(
  assetIds: readonly string[],
  newer: readonly ImageAnalysis[] | undefined,
  older: readonly ImageAnalysis[] | undefined,
  keyOf: (assetId: string) => string,
): ImageAnalysis[] | undefined {
  const byKey = new Map<string, ImageAnalysis>();
  for (const entry of [...older ?? [], ...newer ?? []]) {
    const key = keyOf(entry.assetId);
    byKey.set(key, { ...byKey.get(key), ...entry });
  }
  const merged = [...new Set(assetIds)].flatMap((assetId) => {
    const entry = byKey.get(keyOf(assetId));
    return entry ? [{ assetId, ...(entry.palette ? { palette: entry.palette } : {}), ...(entry.ocr ? { ocr: entry.ocr } : {}) }] : [];
  });
  return merged.length ? merged : undefined;
}

/**
 * A second ID for an item whose own ID is taken here by another type of item: clearing a link's address keeps its
 * ID and makes it a note. The same input always gives the same ID, so merging a backup again finds the item it
 * added the first time instead of adding another.
 */
export function alternateItemId(id: string, purpose: string): string {
  const words = [0, 1, 2, 3].map((seed) => {
    let hash = 0x811c9dc5;
    for (const char of `${seed}:${purpose}:${id}`) hash = Math.imul(hash ^ char.codePointAt(0)!, 0x01000193) >>> 0;
    return hash.toString(16).padStart(8, "0");
  });
  const hex = words.join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20)}`;
}
