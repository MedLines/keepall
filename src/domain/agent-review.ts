// Shapes a planned proposal for people: changes grouped by what they do, with each item's effects, so a review
// shows "Add tag dark ui to these 21 images" once, however many agent calls suggested it. Everything here is data;
// the review puts it in words in the interface language.
import { itemFingerprint, type ChangeRequest, type PlannedStep, type RecordChange, type StepEffect, type UndoKept } from "./agent-changes";
import type { Item } from "./item";

/** What a review group does, for its heading. */
export type ReviewGroupTitle =
  | { kind: "collection"; to: string; isNew: boolean }
  | { kind: "unsorted" }
  | { kind: "tag"; op: "add" | "remove"; tag: string }
  | { kind: "note" }
  | { kind: "trash" }
  | { kind: "rename"; from: string; to: string }
  | { kind: "create" };

export type ReviewGroup = {
  id: string;
  kind: StepEffect["kind"];
  title: ReviewGroupTitle;
  /** Why the agent suggested it, when it said. */
  reasons: string[];
  effects: StepEffect[];
  itemIds: string[];
  /** Trash and replaced notes deserve a second look. */
  caution: boolean;
};

const KNOWN_AGENTS: Record<string, string> = {
  "claude-code": "Claude Code", claude: "Claude", "claude-ai": "Claude", codex: "Codex", "codex-mcp-client": "Codex",
  opencode: "OpenCode", cursor: "Cursor", "keepall cli": "Keepall CLI",
};

/** "claude-code" → "Claude Code". MCP clients report machine names; people read product names. */
export function agentDisplayName(name: string): string {
  const trimmed = name.trim();
  const known = KNOWN_AGENTS[trimmed.toLowerCase()];
  if (known) return known;
  if (trimmed === trimmed.toLowerCase() && /[-_]/.test(trimmed)) {
    return trimmed.split(/[-_\s]+/).filter(Boolean).map((word) => word[0].toUpperCase() + word.slice(1)).join(" ");
  }
  return trimmed || "An agent";
}

const ORDER: Record<StepEffect["kind"], number> = { create: 0, collection: 1, tag: 2, note: 3, rename: 4, trash: 5 };

function groupOf(effect: StepEffect): { id: string; title: ReviewGroupTitle } {
  switch (effect.kind) {
    case "collection":
      return effect.to
        ? { id: `collection:${effect.to.toLowerCase()}`, title: { kind: "collection", to: effect.to, isNew: effect.isNew } }
        : { id: "collection:", title: { kind: "unsorted" } };
    case "tag":
      return { id: `tag:${effect.op}:${effect.tag.toLowerCase()}`, title: { kind: "tag", op: effect.op, tag: effect.tag } };
    case "note":
      return { id: "note", title: { kind: "note" } };
    case "trash":
      return { id: "trash", title: { kind: "trash" } };
    case "rename":
      return { id: effect.key, title: { kind: "rename", from: effect.from, to: effect.to } };
    case "create":
      return { id: "create", title: { kind: "create" } };
  }
}

function isCaution(effect: StepEffect) {
  return effect.kind === "trash" || (effect.kind === "note" && !!effect.before.trim() && !effect.after.startsWith(effect.before.trim()));
}

function addEffect(group: ReviewGroup, effect: StepEffect, seen: Set<string>) {
  if (seen.has(effect.key)) return;
  seen.add(effect.key);
  group.effects.push(effect);
  if ("itemId" in effect && !group.itemIds.includes(effect.itemId)) group.itemIds.push(effect.itemId);
  if (isCaution(effect)) group.caution = true;
}

export function groupEffects(steps: ReadonlyArray<Pick<PlannedStep, "effects"> & { reason?: string }>): ReviewGroup[] {
  const groups = new Map<string, ReviewGroup>();
  const seen = new Map<string, Set<string>>();
  for (const step of steps) {
    for (const effect of step.effects) {
      const { id, title } = groupOf(effect);
      let group = groups.get(id);
      if (!group) {
        group = { id, kind: effect.kind, title, reasons: [], effects: [], itemIds: [], caution: false };
        groups.set(id, group);
        seen.set(id, new Set());
      }
      if (step.reason && !group.reasons.includes(step.reason)) group.reasons.push(step.reason);
      addEffect(group, effect, seen.get(id)!);
    }
  }
  return [...groups.values()].sort((left, right) => ORDER[left.kind] - ORDER[right.kind] || right.itemIds.length - left.itemIds.length);
}

/** Each item's effects across all groups, for reviewing one item at a time. */
export function effectsByItem(groups: readonly ReviewGroup[]): Map<string, StepEffect[]> {
  const byItem = new Map<string, StepEffect[]>();
  for (const group of groups) {
    for (const effect of group.effects) {
      if (!("itemId" in effect)) continue;
      byItem.set(effect.itemId, [...(byItem.get(effect.itemId) ?? []), effect]);
    }
  }
  return byItem;
}

/** A short label for one effect on one item, for chips. */
export function reviewSummary(groups: readonly ReviewGroup[]) {
  const items = new Set(groups.flatMap((group) => group.itemIds));
  const count = (kind: StepEffect["kind"]) => groups.filter((group) => group.kind === kind).length;
  return {
    items: items.size,
    effects: groups.reduce((total, group) => total + group.effects.length, 0),
    collections: count("collection"),
    tags: count("tag"),
    notes: groups.find((group) => group.kind === "note")?.effects.length ?? 0,
    trash: groups.find((group) => group.kind === "trash")?.effects.length ?? 0,
  };
}

/** What the reviewer settles on for one item, starting from the agent's suggestion. */
export type ItemDecision = {
  /** Collection name, or null for Unsorted. */
  collection: string | null;
  tags: string[];
  /** The note text to save, or null to leave the note as it is. */
  note: string | null;
  trash: boolean;
};

/** The agent's suggestion for one item, as a starting decision. */
export function suggestedDecision(item: Item, effects: readonly StepEffect[], names: ItemNames): ItemDecision {
  let collection = item.collectionIds[0] ? names.collections.get(item.collectionIds[0]) ?? null : null;
  const tags = item.tagIds.flatMap((id) => names.tags.get(id) ?? []);
  let note: string | null = null;
  let trash = false;
  for (const effect of effects) {
    if (effect.kind === "collection") collection = effect.to;
    if (effect.kind === "tag" && effect.op === "add" && !tags.some((tag) => tag.toLowerCase() === effect.tag.toLowerCase())) tags.push(effect.tag);
    if (effect.kind === "tag" && effect.op === "remove") tags.splice(0, tags.length, ...tags.filter((tag) => tag.toLowerCase() !== effect.tag.toLowerCase()));
    if (effect.kind === "note") note = effect.after;
    if (effect.kind === "trash") trash = true;
  }
  return { collection, tags, note, trash };
}

type ItemNames = { collections: ReadonlyMap<string, string>; tags: ReadonlyMap<string, string> };

/**
 * An item as the review shows it, for telling whether its note, collection or tags changed before a decision applies,
 * or another tab saved its file meanwhile.
 */
export function shownItem(item: Item, names: ItemNames): string {
  const files = "assetIds" in item ? item.assetIds : "assetId" in item ? item.assetId : null;
  return JSON.stringify([itemFingerprint(item), files, item.collectionIds.map((id) => names.collections.get(id)), item.tagIds.map((id) => names.tags.get(id))]);
}

/**
 * What the reviewer changed in one suggestion, `before`, made again in the one that replaced it, `now`: an item edited
 * elsewhere keeps those edits, and the reviewer keeps theirs.
 */
export function adjustedDecision(before: ItemDecision, decided: ItemDecision, now: ItemDecision): ItemDecision {
  return {
    collection: decided.collection === before.collection ? now.collection : decided.collection,
    tags: [...now.tags.filter((tag) => !before.tags.includes(tag) || decided.tags.includes(tag)), ...decided.tags.filter((tag) => !before.tags.includes(tag) && !now.tags.includes(tag))],
    // The review only takes the agent's note or leaves it out.
    note: before.note !== null && decided.note === null ? null : now.note,
    trash: decided.trash === before.trash ? now.trash : decided.trash,
  };
}

/** The requests that take one item from where it is to the reviewer's decision. Planned like any agent change. */
export function decisionRequests(item: Item, decision: ItemDecision, tagNames: ReadonlyMap<string, string>): ChangeRequest[] {
  const current = item.tagIds.flatMap((id) => tagNames.get(id) ?? []);
  const lower = (names: readonly string[]) => new Set(names.map((name) => name.toLowerCase()));
  const wanted = lower(decision.tags);
  const have = lower(current);
  const requests: ChangeRequest[] = [
    { kind: "move", itemIds: [item.id], collection: decision.collection },
    { kind: "tag", itemIds: [item.id], add: decision.tags.filter((tag) => !have.has(tag.toLowerCase())), remove: current.filter((tag) => !wanted.has(tag.toLowerCase())) },
  ];
  if (decision.note !== null) requests.push({ kind: "note", itemId: item.id, text: decision.note, replace: true });
  if (decision.trash) requests.push({ kind: "trash", itemIds: [item.id] });
  return requests.filter((request) => request.kind !== "tag" || request.add.length || request.remove.length);
}

/** What happened to one item, for a chip. A null name is a collection or tag that no longer exists. */
export type ItemChange =
  | { kind: "saved" }
  | { kind: "trashed" }
  | { kind: "restored" }
  | { kind: "moved"; to: string | null }
  | { kind: "unsorted" }
  | { kind: "tagAdded"; tag: string | null }
  | { kind: "tagRemoved"; tag: string | null }
  | { kind: "note" };

/** Names a summary line lists: the first few, and how many more. A null name no longer exists. */
export type NameList = { names: Array<string | null>; more: number };

/** One line of a change's summary. `count` is how many items it covers. */
export type DigestLine =
  | { kind: "moved"; count: number; to: string | null }
  | { kind: "unsorted"; count: number }
  | { kind: "tagged"; count: number; tags: NameList }
  | { kind: "untagged"; count: number; tags: NameList }
  | { kind: "notes"; count: number }
  | { kind: "saved"; count: number }
  | { kind: "trashed"; count: number }
  | { kind: "renamed"; from: string; to: string };

/** An item as the changes left it, what happened to it, and how it was before them (null for one they saved). */
export type ItemDigest = { item: Item; before: Item | null; changes: ItemChange[] };
/** A change described for people: one line per kind of effect, and each item with what happened to it. */
export type ChangeDigest = { summary: DigestLine[]; items: ItemDigest[] };
type Names = { tags: ReadonlyMap<string, string>; collections: ReadonlyMap<string, string> };

function itemChanges(before: Item | null, after: Item, names: Names): ItemChange[] {
  if (!before) return [{ kind: "saved" }];
  if (after.deletedAt !== undefined && before.deletedAt === undefined) return [{ kind: "trashed" }];
  const changes: ItemChange[] = [];
  if (after.deletedAt === undefined && before.deletedAt !== undefined) changes.push({ kind: "restored" });
  if (after.collectionIds[0] !== before.collectionIds[0]) {
    changes.push(after.collectionIds[0] ? { kind: "moved", to: names.collections.get(after.collectionIds[0]) ?? null } : { kind: "unsorted" });
  }
  for (const id of after.tagIds) if (!before.tagIds.includes(id)) changes.push({ kind: "tagAdded", tag: names.tags.get(id) ?? null });
  for (const id of before.tagIds) if (!after.tagIds.includes(id)) changes.push({ kind: "tagRemoved", tag: names.tags.get(id) ?? null });
  const note = (item: Item) => String((item as Record<string, unknown>)[item.type === "note" ? "content" : item.type === "image" ? "caption" : "noteContent"] ?? "");
  if (note(after) !== note(before)) changes.push({ kind: "note" });
  return changes;
}

function listNames(values: ReadonlyArray<string | null>, limit = 3): NameList {
  return { names: values.slice(0, limit), more: Math.max(0, values.length - limit) };
}

/** Each touched item's first before-copy and last state, plus every tag and collection name the changes mention. */
function collect(changes: ReadonlyArray<readonly RecordChange[]>, names: Names) {
  const known = { tags: new Map(names.tags), collections: new Map(names.collections) };
  const items = new Map<string, { before: Item | null; after: Item }>();
  const renames: DigestLine[] = [];
  for (const record of changes.flat()) {
    if (record.table === "items") {
      items.set(record.id, { before: items.has(record.id) ? items.get(record.id)!.before : record.before, after: record.after });
      continue;
    }
    const row = record.after ?? record.before;
    if (!row) continue;
    (record.table === "tags" ? known.tags : known.collections).set(record.id, row.name);
    if (record.table === "collections" && record.before && record.after && record.before.name !== record.after.name) {
      renames.push({ kind: "renamed", from: record.before.name, to: record.after.name });
    }
  }
  return { known, items, renames };
}

const UNSORTED = Symbol("unsorted");

function summarize(digests: readonly ItemDigest[], renames: readonly DigestLine[]): DigestLine[] {
  const count = (kind: ItemChange["kind"]) => digests.filter((entry) => entry.changes.some((change) => change.kind === kind)).length;
  const all = digests.flatMap((entry) => entry.changes);
  // Moves by destination, in the order they first appear: a collection name, null for one that no longer exists, or Unsorted.
  const moves = new Map<string | null | typeof UNSORTED, { line: DigestLine; total: number }>();
  for (const change of all) {
    if (change.kind !== "moved" && change.kind !== "unsorted") continue;
    const key = change.kind === "unsorted" ? UNSORTED : change.to;
    const entry = moves.get(key) ?? { line: change.kind === "unsorted" ? { kind: "unsorted", count: 0 } : { kind: "moved", count: 0, to: change.to }, total: 0 };
    entry.total += 1;
    moves.set(key, entry);
  }
  const tagNames = (kind: "tagAdded" | "tagRemoved") => [...new Set(all.flatMap((change) => (change.kind === kind ? [change.tag] : [])))];
  const added = tagNames("tagAdded");
  const removed = tagNames("tagRemoved");
  const lines: DigestLine[] = [...moves.values()].map(({ line, total }) => ({ ...line, count: total }) as DigestLine);
  if (added.length) lines.push({ kind: "tagged", count: count("tagAdded"), tags: listNames(added) });
  if (removed.length) lines.push({ kind: "untagged", count: count("tagRemoved"), tags: listNames(removed) });
  const notes = count("note");
  const saved = count("saved");
  const trashed = count("trashed");
  if (notes) lines.push({ kind: "notes", count: notes });
  if (saved) lines.push({ kind: "saved", count: saved });
  if (trashed) lines.push({ kind: "trashed", count: trashed });
  return [...lines, ...renames];
}

/**
 * Describes one or more applied changes from their before-copies: what moved where, which tags were added, and
 * so on, rather than the agent's request text. For several changes, each item counts once, from its first
 * before-copy to its last state.
 */
export function digestChanges(changes: ReadonlyArray<readonly RecordChange[]>, names: Names): ChangeDigest {
  const { known, items, renames } = collect(changes, names);
  const digests = [...items.values()].map(({ before, after }) => ({ item: after, before, changes: itemChanges(before, after, known) })).filter((entry) => entry.changes.length);
  return { summary: summarize(digests, renames), items: digests };
}

/** Where an item stands after a review: changed, put back by Undo, or kept because it changed again since. */
export type ChangedItem = ItemDigest & { state: "applied" | "undone" | "kept" };

/** The journal entries of one review, oldest first, with what Undo did to each. */
type JournalEntry = { records: readonly RecordChange[]; undoneAt?: number; undoKeptNotes?: ReadonlyArray<UndoKept | string> };

/**
 * Every item a review changed, across all its journal entries (items applied one at a time and the rest at once),
 * with what happened to it. An item Undo left as it is, because it was edited since, is `kept`.
 */
export function reviewedItems(entries: readonly JournalEntry[], names: Names): ChangedItem[] {
  const kept = new Set(entries.flatMap((entry) => (entry.undoKeptNotes ?? []).flatMap((note) => (typeof note !== "string" && note.kind === "itemEdited" && note.itemId ? [note.itemId] : []))));
  return digestChanges(entries.map((entry) => entry.records), names).items.map((digest) => {
    const owners = entries.filter((entry) => entry.records.some((record) => record.table === "items" && record.id === digest.item.id));
    let state: ChangedItem["state"] = "applied";
    if (kept.has(digest.item.id)) state = "kept";
    else if (owners.length && owners.every((entry) => entry.undoneAt !== undefined)) state = "undone";
    return { ...digest, state };
  });
}
