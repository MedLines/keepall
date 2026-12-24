import type { Item } from "./item";
import { joinNoteVersions } from "./note";

/**
 * Which texts an item had before, so that two libraries that merge can tell an edit from a real difference: if one
 * copy's text is one the other copy had and replaced, it is only an earlier version. The database keeps the list
 * (persistence/text-history.ts), backups carry it, and `normalizeItem` hides it from everything else.
 *
 * Every time a text is written counts as its own writing, because a text can be deleted and put back. The first
 * writing is known by the text's hash; each later one gets an ID of its own. The list says which writings were
 * replaced, and which one a text that was put back is. A text gives way only when the other side replaced all of its
 * writings. So a deletion never reaches a text that someone put back without having seen it deleted there.
 *
 * A text that merges joined is a set of versions, each with its own writings, so replacing one says nothing about the
 * others. What the list doesn't know makes a merge keep both texts.
 */
export type TextHistory = { earlierTexts?: string[] };
export type WithTextHistory<T> = T & TextHistory;

/**
 * Entries for replaced writings a list keeps: at least the last 50, as one that was put back takes two, its hash and
 * its ID. Each is 11 characters, so an item changed this often carries up to 1,400 bytes.
 */
export const TEXT_HISTORY_LIMIT = 100;
/** Texts now in the item that were put back, 23 characters each. Dropping one could lose it, so the limit is wide. */
const PUT_BACK_LIMIT = 200;
/** Losing more versions than this at once records the whole text instead, so one save can't push out the list. */
const MAX_RECORDED_VERSIONS = 10;

/** `hash` or `id`: a replaced writing. `hash:id`: the item holds the text with that hash, put back as writing `id`. */
const ENTRY = /^(?:[0-9a-z]{11}:)?[0-9a-z]{11}$/;
/** The list keeps no single record of something it lost, so a text that is added may be one that was put back. */
const PARTIAL = "00000000000";
/** Nothing to remember, but the item was last saved by a release that keeps lists. Earlier releases drop them. */
const KEPT = "00000000001";
/** The opposite: a merge took the item from such an earlier release. */
const DROPPED = "00000000002";
const MARKS = [PARTIAL, KEPT, DROPPED];

type Writings = {
  /** Oldest first. */
  replaced: Set<string>;
  /** Text hash and writing ID. */
  putBack: [hash: string, id: string][];
  partial: boolean;
};

function readList(list: readonly string[] = []): Writings {
  const replaced = new Set(list.filter((entry) => entry.length === 11 && !MARKS.includes(entry)));
  const putBack = list.filter((entry) => entry.length > 11).map((entry): [string, string] => [entry.slice(0, 11), entry.slice(12)]);
  return { replaced, putBack: putBack.filter(([, id]) => !replaced.has(id)), partial: list.includes(PARTIAL) };
}

/** Whether an entry says that something in the item was put back. */
export const isPutBack = (entry: string) => entry.length > 11;

function writeList({ replaced, putBack, partial }: Writings): string[] {
  return [
    ...(partial || replaced.size > TEXT_HISTORY_LIMIT ? [PARTIAL] : []),
    ...[...replaced].slice(-TEXT_HISTORY_LIMIT),
    ...new Set(putBack.slice(-PUT_BACK_LIMIT).map((entry) => entry.join(":"))),
  ];
}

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
/** One version of a text, which for most texts is all of it. */
export const versionEntry = (version: string) => shortHash(`version:${trimmed(version)}`);
export const wholeEntry = (text: string) => shortHash(`text:${trimmed(text)}`);
/** A document's file, by its content hash. */
export const fileEntry = (contentHash: string) => shortHash(`file:${contentHash}`);

/** The usable part of a list from a backup. Damaged entries are dropped, which can only make a merge keep more. */
export function parseTextHistory(raw: unknown): TextHistory {
  if (!Array.isArray(raw)) return {};
  const usable = raw.slice(-(TEXT_HISTORY_LIMIT + PUT_BACK_LIMIT + 1)).filter((entry): entry is string => typeof entry === "string" && ENTRY.test(entry));
  const list = writeList(readList(usable));
  if (list.length) return { earlierTexts: list };
  const mark = usable.find((entry) => entry === KEPT || entry === DROPPED);
  return mark ? { earlierTexts: [mark] } : {};
}

/**
 * Both sides' replaced writings in one. When they don't fit, each side keeps its latest half. Merging the same
 * backup again changes nothing, except that right after such a cut it can swap some entries once. The text stays.
 */
function joinReplaced(kept: ReadonlySet<string>, added: ReadonlySet<string>): Set<string> {
  const all = new Set([...kept, ...added]);
  if (all.size <= TEXT_HISTORY_LIMIT) return all;
  const half = TEXT_HISTORY_LIMIT / 2;
  const latest = [...added].slice(-half);
  if (latest.every((entry) => kept.has(entry))) return new Set(kept);
  return new Set([...[...kept].slice(-half), ...latest]);
}

function joinLists(kept: readonly string[] | undefined, added: readonly string[] | undefined): Writings {
  const [a, b] = [readList(kept), readList(added)];
  const replaced = joinReplaced(a.replaced, b.replaced);
  const cut = replaced.size < new Set([...a.replaced, ...b.replaced]).size;
  return {
    replaced, partial: a.partial || b.partial || cut,
    putBack: [...a.putBack, ...b.putBack].filter(([, id]) => !a.replaced.has(id) && !b.replaced.has(id)),
  };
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

const partsOf = (text: string) => trimmed(text) ? versionsOf(text).filter((version) => version.trim()) : [];

/** What an item holds that has writings: the versions of its text, and a document's file. */
export type Written = { text: string; file?: string };

/** The names under which a part can be in a list: its hash, also as the other library writes it. */
type Named = { key: string; names: string[] };

function namesOf({ text, file }: Written, { comparable = (form) => form, alias = (form) => form }: TextForms = {}): Named[] {
  const parts = partsOf(text);
  const named = parts.map((part) => ({ key: trimmed(comparable(part)), names: [...new Set([versionEntry(part), versionEntry(alias(part))])] }));
  if (parts.length > MAX_RECORDED_VERSIONS) named.push({ key: `whole:${trimmed(comparable(text))}`, names: [...new Set([wholeEntry(text), wholeEntry(alias(text))])] });
  if (file) named.push({ key: `file:${file}`, names: [fileEntry(file)] });
  return named;
}

const idsIn = ({ putBack }: Writings, names: readonly string[]) => putBack.filter(([hash]) => names.includes(hash)).map(([, id]) => id);

/** Records what `before` holds and `after` does not as replaced, and drops the IDs of what is gone. */
function replaceWritings(writings: Writings, before: Written, after: Written, forms?: TextForms) {
  const held = namesOf(after, forms);
  const keys = new Set(held.map(({ key }) => key));
  const lost = namesOf(before, forms).filter(({ key }) => !keys.has(key));
  const lostParts = lost.filter(({ key }) => !key.startsWith("file:") && !key.startsWith("whole:"));
  const tooMany = lostParts.length > MAX_RECORDED_VERSIONS;
  const gone = tooMany ? lost.filter((part) => !lostParts.includes(part)) : lost.filter(({ key }) => !key.startsWith("whole:"));
  for (const { names } of gone) {
    // The hash too: a copy that went through a release without lists has lost the ID.
    for (const entry of [...names, ...idsIn(writings, names)]) writings.replaced.add(entry);
  }
  if (tooMany) writings.partial = true;
  writings.putBack = writings.putBack.filter(([hash, id]) => !writings.replaced.has(id) && held.some(({ names }) => names.includes(hash)));
}

/** A new writing's ID. Random, so that putting a text back on two devices gives two writings. */
const newWriting = () => shortHash(`writing:${crypto.randomUUID()}`);

/**
 * Gives each part that is here although its last known writing was replaced a writing of its own. Lists it under all
 * its names, because the next save knows only the one with this library's image IDs.
 */
function recordPutBack(writings: Writings, parts: readonly Named[], mayBeBack: (part: Named) => boolean = () => false) {
  for (const part of parts) {
    const ids = idsIn(writings, part.names);
    if (!ids.length && (part.names.some((name) => writings.replaced.has(name)) || mayBeBack(part))) ids.push(newWriting());
    for (const name of part.names) {
      for (const id of ids) if (!writings.putBack.some(([hash, known]) => hash === name && known === id)) writings.putBack.push([name, id]);
    }
  }
}

/**
 * The list after one save. A text that was replaced before and is here again becomes a new writing.
 * `fromMerge`: the list the save brings, which already covers what the merge changed.
 */
export function historyAfterSave(stored: readonly string[] | undefined, fromMerge: readonly string[] | undefined, before: Written, after: Written): string[] {
  const writings = joinLists(stored, fromMerge);
  const already = new Set(namesOf(before).map(({ key }) => key));
  if (!fromMerge) {
    // What goes now is the latest to go, also when it went before.
    const kept = new Set(namesOf(after).map(({ key }) => key));
    for (const { key, names } of namesOf(before)) if (!kept.has(key)) for (const name of names) if (writings.replaced.delete(name)) writings.replaced.add(name);
  }
  replaceWritings(writings, before, after);
  recordPutBack(writings, namesOf(after), ({ key }) => writings.partial && !fromMerge && !already.has(key));
  return writeList(writings);
}

/** The list after a merge: both lists, with what each side has and the result has not as replaced. */
export function historyAfterMerge(newer: Written & TextHistory, older: Written & TextHistory, result: Written, forms?: TextForms): string[] {
  const writings = joinLists(newer.earlierTexts, older.earlierTexts);
  for (const side of [newer, older]) replaceWritings(writings, side, result, forms);
  // Such as the newer text when each side had replaced all the other one holds.
  recordPutBack(writings, namesOf(result, forms));
  return writeList(writings);
}

/** Whether a release without lists saved this item last, so nothing tells which of its texts were put back. */
export const lacksList = (item: { createdAt: number; updatedAt: number } & TextHistory) =>
  item.updatedAt !== item.createdAt && (!item.earlierTexts?.length || item.earlierTexts[0] === DROPPED);

export const KEPT_LIST: readonly string[] = [KEPT];
export const DROPPED_LIST: readonly string[] = [DROPPED];
export const PARTIAL_LIST: readonly string[] = [PARTIAL];

/**
 * What `side` holds that the other one had and replaced: the versions of its text, and whether its file. A text that
 * came back in a release without lists has no writing ID, so it never gives way.
 */
export function gaveWay(side: Written & TextHistory, other: Written & TextHistory, forms?: TextForms): { versions: string[]; file: boolean } {
  const [mine, theirs] = [readList(side.earlierTexts), readList(other.earlierTexts)];
  if (!theirs.replaced.size) return { versions: [], file: false };
  const held = new Set(namesOf(other, forms).map(({ key }) => key));
  const replaced = ({ names }: Named) => {
    const ids = idsIn(mine, names);
    if (ids.length) return ids.every((id) => theirs.replaced.has(id));
    return !names.some((name) => mine.replaced.has(name)) && names.some((name) => theirs.replaced.has(name));
  };
  const parts = partsOf(side.text);
  const named = namesOf(side, forms);
  const whole = named.find(({ key }) => key.startsWith("whole:"));
  const wholeReplaced = whole !== undefined && !held.has(whole.key) && replaced(whole);
  const versions = parts.filter((_part, index) => {
    const part = named[index];
    return !held.has(part.key) && (replaced(part) || (wholeReplaced && !idsIn(mine, part.names).length && !part.names.some((name) => mine.replaced.has(name))));
  });
  const file = named.find(({ key }) => key.startsWith("file:"));
  return { versions, file: file !== undefined && !held.has(file.key) && replaced(file) };
}
