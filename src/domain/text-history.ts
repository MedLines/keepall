import type { Item } from "./item";
import { joinNoteVersions } from "./note";

/**
 * Which texts an item had before, as short hashes. It tells an edit from a real difference when two libraries merge:
 * if the older copy's text is one the newer copy used to have, the older copy is only an earlier version. The database
 * keeps the list (persistence/text-history.ts), backups carry it, and `normalizeItem` hides it from everything else.
 *
 * A text that merges joined is a set of versions, and each one is recorded on its own when it goes, so replacing one
 * says nothing about the others. A missing entry makes a merge keep both texts, so anything unsure is left out.
 */
export type TextHistory = { earlierTexts?: string[] };
export type WithTextHistory<T> = T & TextHistory;

/** About 700 bytes for an item changed this often. Each entry is 11 characters. */
export const TEXT_HISTORY_LIMIT = 50;
/** Losing more versions than this at once records the whole text instead, so one save can't push out the list. */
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

const trimmed = (text: string) => unixLines(text).trim();
/** One version of a text, which for most texts is all of it. A note that was empty counts as one too. */
export const versionEntry = (version: string) => shortHash(`version:${trimmed(version)}`);
export const wholeEntry = (text: string) => shortHash(`text:${trimmed(text)}`);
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

/** How to compare and look up texts whose image IDs differ between two libraries. */
export type TextForms = {
  /** The form in which the same text is equal in both. */
  comparable?: (text: string) => string;
  /** The text as the other library writes it. */
  alias?: (text: string) => string;
};

/** The versions of a text, trimmed and in the form to compare: one empty version for an empty text. */
export function versionKeys(text: string, comparable: (text: string) => string = (form) => form): string[] {
  const versions = versionsOf(comparable(text)).map((version) => version.trim());
  return versions.some(Boolean) ? versions.filter(Boolean) : [""];
}

/** The entries for what a text loses when `next` replaces it. */
export function replacedEntries(previous: string, next: string, { comparable = (text) => text, alias = (text) => text }: TextForms = {}): string[] {
  if (previous === next) return [];
  const kept = new Set(versionKeys(next, comparable));
  const versions = trimmed(previous) ? versionsOf(previous).filter((version) => version.trim()) : [""];
  const gone = versions.filter((version) => !kept.has(trimmed(comparable(version))));
  const entries = gone.length <= MAX_RECORDED_VERSIONS
    ? gone.flatMap((version) => [versionEntry(version), versionEntry(alias(version))])
    : [wholeEntry(previous), wholeEntry(alias(previous))];
  return [...new Set(entries)];
}

/** The versions of `text` that a list says were replaced. */
export function replacedVersions(history: readonly string[] | undefined, text: string, { alias = (form) => form }: TextForms = {}): ReadonlySet<string> {
  const versions = trimmed(text) ? versionsOf(text).filter((version) => version.trim()) : [""];
  if (!history?.length) return new Set();
  const known = new Set(history);
  const has = (entry: (text: string) => string, form: string) => known.has(entry(form)) || known.has(entry(alias(form)));
  return new Set(has(wholeEntry, text) ? versions : versions.filter((version) => has(versionEntry, version)));
}
