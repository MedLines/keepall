import type { SavedArticle } from "./article";
import type { ImageAnalysis } from "./image-analysis";
import { joinNoteVersions } from "./note";
import { joinVersions, textEntry, unixLines, versionEntry, versionsOf } from "./text-history";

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
export type TextPast = {
  /** The lists of earlier texts (see text-history.ts). */
  newer?: readonly string[];
  older?: readonly string[];
  /** The older copy is the item as it was created, from before there were lists. */
  olderIsOriginal?: boolean;
  /** Another form a list can hold the text in: image IDs inside a note can differ between libraries. */
  alias?: (text: string) => string;
};

/**
 * The text two copies of an item leave. When one side's text is an earlier version of the other's, the later one
 * stays as it is, deletions included. When both were written since, nothing is lost: the versions only the older text
 * has go under the newer text, except those the newer side had and replaced, and the same the other way round.
 * Returns `newer` or `older` itself when it already is the result. `comparable` maps a text to the form used for
 * comparing.
 */
export function mergeWrittenText(
  newer: WrittenText,
  older: WrittenText,
  { comparable = (text) => text, ...past }: TextPast & { comparable?: (text: string) => string } = {},
): WrittenText {
  const normalize = (text = "") => unixLines(comparable(text)).trim();
  const newerText = normalize(newer.text);
  const olderText = normalize(older.text);
  if (newerText === olderText) return newer;

  const had = (history: readonly string[] | undefined, text: string, entries: ((text: string) => string)[]) =>
    Boolean(history?.length) && [text, ...(past.alias ? [past.alias(text)] : [])].some((form) => entries.some((entry) => history!.includes(entry(form))));
  // When each had the other's text, the later date decides.
  if (past.olderIsOriginal || had(past.newer, older.text ?? "", [textEntry])) return newer;
  if (had(past.older, newer.text ?? "", [textEntry])) return older;
  if (!olderText) return newer;
  if (!newerText) return older;

  let searched = 0;
  const lackedBy = (whole: string, text: string) => {
    const held = new Set(versionsOf(whole).map((version) => version.trim()));
    return versionsOf(text).filter((raw) => {
      const version = normalize(raw);
      if (!version || held.has(version)) return false;
      searched += whole.length + version.length;
      return searched > SEARCH_LIMIT || !includesWhole(whole, version);
    });
  };
  const replacedBy = (history: readonly string[] | undefined) => (version: string) => had(history, version, [textEntry, versionEntry]);
  const onlyOlder = lackedBy(newerText, older.text!);
  const onlyNewer = lackedBy(olderText, newer.text!);
  const newerKept = without(newer, onlyNewer.filter(replacedBy(past.older)));
  const olderReplaced = onlyOlder.filter(replacedBy(past.newer));
  const added = onlyOlder.filter((version) => !olderReplaced.includes(version));
  if (!added.length) return newerKept;
  if (onlyNewer.every(replacedBy(past.older))) return without(older, olderReplaced);
  return {
    text: joinNoteVersions(newerKept.text!, added.length === versionsOf(older.text!).length ? older.text! : joinVersions(added)),
    ...(newer.format === "markdown" || older.format === "markdown" ? { format: "markdown" as const } : {}),
  };
}

/** The text without some of its versions, or as it is when nothing would be left. */
function without(written: WrittenText, versions: readonly string[]): WrittenText {
  if (!versions.length) return written;
  const text = joinVersions(versionsOf(written.text!).filter((version) => !versions.includes(version)));
  return text.trim() ? { ...written, text } : written;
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
