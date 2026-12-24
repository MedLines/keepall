import type { SavedArticle } from "./article";
import type { ImageAnalysis } from "./image-analysis";
import { joinNoteVersions } from "./note";
import { joinVersions, replacedVersions, unixLines, versionKeys, versionsOf, type TextForms } from "./text-history";

/**
 * Pure rules for merging what two copies of one item hold. "Newer" is the side with the later `updatedAt`. That
 * date also moves when a preview is fetched again, so the newer side never erases content only the older side has.
 */

/** Text a person wrote: a note, a caption, or the note on a link, video or document. */
export type WrittenText = { text?: string; format?: "plain" | "markdown" };

const WORD = /[\p{L}\p{N}]/u;
/**
 * How many characters one merge of two texts may search, so no text freezes the screen. Past it a version counts
 * as not found, which keeps it: a repeated paragraph is better than a lost one.
 */
const SEARCH_LIMIT = 4_000_000;

function isWordAt(text: string, index: number): boolean {
  const code = text.codePointAt(index);
  return code !== undefined && WORD.test(String.fromCodePoint(code));
}

function isWordBefore(text: string, index: number): boolean {
  if (index <= 0) return false;
  const pair = index > 1 ? text.codePointAt(index - 2)! : 0;
  return pair > 0xffff ? WORD.test(String.fromCodePoint(pair)) : isWordAt(text, index - 1);
}

/**
 * Whether `part` appears in `whole` without cutting a word: "art" is not in "start". Reads each character once
 * (Knuth-Morris-Pratt); with `indexOf`, a few hundred thousand repeated letters took half a minute.
 */
function includesWhole(whole: string, part: string): boolean {
  if (part.length > whole.length) return false;
  // border[i]: the length of the longest start of `part` that `part` up to i also ends with.
  const border = new Uint32Array(part.length);
  for (let i = 1, matched = 0; i < part.length; i += 1) {
    while (matched && part.charCodeAt(i) !== part.charCodeAt(matched)) matched = border[matched - 1];
    if (part.charCodeAt(i) === part.charCodeAt(matched)) matched += 1;
    border[i] = matched;
  }
  const startsInWord = isWordAt(part, 0);
  const endsInWord = isWordBefore(part, part.length);
  for (let i = 0, matched = 0; i < whole.length; i += 1) {
    while (matched && whole.charCodeAt(i) !== part.charCodeAt(matched)) matched = border[matched - 1];
    if (whole.charCodeAt(i) === part.charCodeAt(matched)) matched += 1;
    if (matched < part.length) continue;
    const cutsStart = startsInWord && isWordBefore(whole, i + 1 - part.length);
    if (!cutsStart && !(endsInWord && isWordAt(whole, i + 1))) return true;
    matched = border[matched - 1];
  }
  return false;
}

/** What is known about where two copies' texts come from. */
export type TextPast = TextForms & {
  /** The lists of earlier texts (see text-history.ts). */
  newer?: readonly string[];
  older?: readonly string[];
  /** The older copy is the item as it was created, from before there were lists. */
  olderIsOriginal?: boolean;
};

/**
 * The versions each side can drop, because the other side had and replaced them. One that came back after it was
 * replaced is dropped only when the other side has nothing this side replaced; when both sides have such a version,
 * nothing but the date can tell, and the older side's goes.
 */
function droppedVersions(newer: string, older: string, past: TextPast) {
  const goneFrom = (text: string, other: string, history: readonly string[] | undefined) => {
    const held = new Set(versionKeys(other, past.comparable));
    return [...replacedVersions(history, text, past)].filter((version) => !held.has(versionKeys(version, past.comparable)[0]));
  };
  const goneNewer = goneFrom(newer, older, past.older);
  const goneOlder = goneFrom(older, newer, past.newer);
  const backInNewer = goneOlder.length ? replacedVersions(past.newer, newer, past) : new Set<string>();
  const backInOlder = goneNewer.length ? replacedVersions(past.older, older, past) : new Set<string>();
  const dropNewer = goneNewer.filter((version) => !backInNewer.has(version));
  const dropOlder = goneOlder.filter((version) => !backInOlder.has(version));
  const dateDecides = dropNewer.length < goneNewer.length && dropOlder.length < goneOlder.length;
  return { newer: dropNewer, older: dateDecides ? goneOlder : dropOlder };
}

/** The text without some of its versions, or undefined when none is left. */
function without(written: WrittenText, dropped: readonly string[]): WrittenText | undefined {
  if (!dropped.length) return written;
  const left = versionsOf(written.text ?? "").filter((version) => !dropped.includes(version));
  return left.some((version) => version.trim()) ? { ...written, text: joinVersions(left) } : undefined;
}

/**
 * The text two copies of an item leave. When one side's text is an earlier version of the other's, the later one
 * stays as it is, deletions included, whatever the dates say. When both were written since, nothing is lost: the
 * versions only the older text has go under the newer text, except those the other side replaced. Returns `newer` or
 * `older` itself when that already is the result.
 */
export function mergeWrittenText(newer: WrittenText, older: WrittenText, past: TextPast = {}): WrittenText {
  const { comparable = (text) => text } = past;
  const normalize = (text = "") => unixLines(comparable(text)).trim();
  if (past.olderIsOriginal || normalize(newer.text) === normalize(older.text)) return newer;

  const dropped = droppedVersions(newer.text ?? "", older.text ?? "", past);
  const newerLeft = without(newer, dropped.newer);
  const olderLeft = without(older, dropped.older);
  // Each side removed all the other has. A note can't be empty, so the newer one stays.
  if (!newerLeft) return olderLeft ?? newer;
  if (!olderLeft || !normalize(olderLeft.text)) return newerLeft;
  if (!normalize(newerLeft.text)) return olderLeft;

  let searched = 0;
  const onlyIn = (written: WrittenText, other: WrittenText) => {
    const whole = normalize(other.text);
    const held = new Set(versionKeys(whole));
    return versionsOf(written.text!).filter((raw) => {
      const version = normalize(raw);
      if (!version || held.has(version)) return false;
      searched += whole.length + version.length;
      return searched > SEARCH_LIMIT || !includesWhole(whole, version);
    });
  };
  const added = onlyIn(olderLeft, newerLeft);
  if (!added.length) return newerLeft;
  if (!onlyIn(newerLeft, olderLeft).length) return olderLeft;
  return {
    text: joinNoteVersions(newerLeft.text!, added.length === versionsOf(olderLeft.text!).length ? olderLeft.text! : joinVersions(added)),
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
