import type { Item } from "./item";
import { joinNoteVersions } from "./note";

/**
 * Which texts an item had before, as short hashes. It tells an edit from a real difference when two libraries merge:
 * if the older copy's text is one the newer copy used to have, the older copy is only an earlier version. The database
 * keeps the list (persistence/text-history.ts), backups carry it, and `normalizeItem` hides it from everything else.
 *
 * A hash that is missing makes a merge keep both texts, so anything unsure is left out rather than guessed.
 */
export type TextHistory = { earlierTexts?: string[] };
export type WithTextHistory<T> = T & TextHistory;

/** About 700 bytes for an item changed this often. Each entry is 11 characters. */
export const TEXT_HISTORY_LIMIT = 50;
/** A text with more parts than this records only itself, so one save can't push out the whole list. */
const MAX_RECORDED_VERSIONS = 10;
const ENTRY = /^[0-9a-z]{11}$/;

const VERSION_BREAK = joinNoteVersions("", "");
export const unixLines = (text: string) => text.replaceAll("\r\n", "\n");
/** The versions earlier merges joined into one text. A text that was never joined is one version. */
export const versionsOf = (text: string) => unixLines(text).split(VERSION_BREAK);
export const joinVersions = (versions: readonly string[]) => versions.join(VERSION_BREAK);

/**
 * A 53-bit hash (cyrb53) in 11 characters. Not Web Crypto: that is asynchronous, and waiting for it ends an
 * IndexedDB transaction.
 */
function shortHash(text: string): string {
  let high = 0xdeadbeef;
  let low = 0x41c6ce57;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    high = Math.imul(high ^ code, 2654435761);
    low = Math.imul(low ^ code, 1597334677);
  }
  high = Math.imul(high ^ (high >>> 16), 2246822507) ^ Math.imul(low ^ (low >>> 13), 3266489909);
  low = Math.imul(low ^ (low >>> 16), 2246822507) ^ Math.imul(high ^ (high >>> 13), 3266489909);
  return (4294967296 * (2097151 & low) + (high >>> 0)).toString(36).padStart(11, "0");
}

const comparable = (text: string) => unixLines(text).trim();
export const textEntry = (text: string) => shortHash(`text:${comparable(text)}`);
/** One version of a joined text. Kept apart from whole texts: losing a version doesn't make the rest an earlier text. */
export const versionEntry = (version: string) => shortHash(`version:${comparable(version)}`);
/** A document's file, by its content hash. */
export const fileEntry = (contentHash: string) => shortHash(`file:${contentHash}`);

/** The usable part of a list from a backup. Damaged entries are dropped, which can only make a merge keep more. */
export function parseTextHistory(raw: unknown): TextHistory {
  if (!Array.isArray(raw)) return {};
  const entries = raw.slice(-TEXT_HISTORY_LIMIT).filter((entry): entry is string => typeof entry === "string" && ENTRY.test(entry));
  return entries.length ? { earlierTexts: [...new Set(entries)] } : {};
}

/**
 * Both lists in one. When they don't fit, each side keeps its latest half. Joining the same list again changes
 * nothing, so neither does merging the same backup again.
 */
export function joinHistories(kept: readonly string[] = [], added: readonly string[] = []): string[] {
  const all = [...new Set([...kept, ...added])];
  if (all.length <= TEXT_HISTORY_LIMIT) return all;
  const half = TEXT_HISTORY_LIMIT / 2;
  const latest = added.slice(-half);
  if (latest.every((entry) => kept.includes(entry))) return [...kept];
  return [...new Set([...kept.slice(-half), ...latest])];
}

/** The list with entries it lacks. The oldest make room. */
export function addEntries(history: readonly string[], entries: readonly string[]): string[] {
  const known = new Set(history);
  const missing = [...new Set(entries)].filter((entry) => !known.has(entry));
  return missing.length ? [...history, ...missing].slice(-TEXT_HISTORY_LIMIT) : [...history];
}

/** The text a person wrote on an item. */
export function writtenTextOf(item: Partial<Item>): string {
  if (item.type === "note") return item.content ?? "";
  if (item.type === "image") return item.caption ?? "";
  return (item as { noteContent?: string }).noteContent ?? "";
}

/** The entries for a text that `next` replaces: the versions it no longer has, then the whole text. */
export function replacedEntries(previous: string, next: string): string[] {
  if (comparable(previous) === comparable(next)) return [];
  const versions = versionsOf(previous);
  const kept = new Set(versionsOf(next).map((version) => version.trim()));
  const gone = versions.length > 1 ? versions.filter((version) => version.trim() && !kept.has(version.trim())) : [];
  return [...gone.length <= MAX_RECORDED_VERSIONS ? gone.map(versionEntry) : [], textEntry(previous)];
}
