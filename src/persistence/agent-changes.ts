import {
  AgentChangeError, createdItemId, createdItemIds, DIRECT_CHANGE_LIMIT, effectKeys, fileFailureText, issueText, itemFingerprint, parseChangeRequest, planChanges, planUndo, restoreFileItem, stepText, withCreatedItemId, type AgentWriteTool,
  type ChangeRequest, type FileSaveFailure, type LibraryState, type PlannedStep, type RecordChange, type SeenItems, type StepIssue, type StepSummary, type UndoKept,
} from "@/domain/agent-changes";
import type { Item } from "@/domain/item";
import { decisionRequests, type ItemDecision } from "@/domain/agent-review";
import type { ChangePlan } from "@/domain/agent-changes";
import { nameIndex } from "@/domain/agent-tools";
import { AgentToolError } from "@/domain/agent-tools";
import { normalizeCollection } from "@/domain/collection";
import { normalizeItem } from "@/domain/item";
import { pairingAccess, type AgentPairing } from "./agent-pairings";
import { getBackupFolderSettings, saveFolderBackup, backupFailureMessage } from "./backup-settings";
import { getDb } from "./db";
import { cleanUpReviewedFiles, hasOriginals, parseFileArgs, pendingBytes, saveFileItems, storePendingFiles } from "./agent-files";

/** Same-origin contexts announce agent changes here: settings refreshes, and open libraries reload. */
export const AGENT_CHANGES_CHANNEL = "keepall-agent-changes";
const JOURNAL_LIMIT = 200;

export type AgentProposalRequest = {
  id: string; tool: AgentWriteTool | "save_file"; request: ChangeRequest;
  /** What it does in US English, for agents. `summary` is the same as data, for people; older suggestions lack it. */
  text: string; summary?: StepSummary;
  seen: SeenItems; addedAt: number;
  /** The agent's one-line reason, shown to the reviewer. */
  reason?: string;
};

/** Why a suggestion didn't apply. */
export type SkipReason =
  | { kind: "notChosen" }
  | { kind: "alreadyDone" }
  | { kind: "skipped" }
  | { kind: "declined" }
  | { kind: "issues"; issues: StepIssue[] }
  | { kind: "saveFailed"; failure: FileSaveFailure };

/** A suggestion that didn't apply. `text` and `reason` are US English for agents; `summary` and `why` are data for people, missing on older results. */
export type SkippedStep = { text: string; reason: string; summary?: StepSummary; why?: SkipReason };
export type AgentProposalResult = { applied: string[]; skipped: SkippedStep[]; changeId?: string; backup: BackupOutcome; effects?: number };

/** Why a suggestion didn't apply, in US English for agents. */
export function skipReasonText(why: SkipReason): string {
  switch (why.kind) {
    case "notChosen": return "Not chosen";
    case "alreadyDone": return "Already done";
    case "skipped": return "Skipped";
    case "declined": return "Declined";
    case "issues": return why.issues.map(issueText).join("; ");
    case "saveFailed": return fileFailureText(why.failure);
  }
}

function skippedStep(summary: StepSummary, why: SkipReason): SkippedStep {
  return { text: stepText(summary), reason: skipReasonText(why), summary, why };
}

/** The error for files that didn't save. */
export function filesNotSaved(failures: readonly FileSaveFailure[]) {
  return new AgentChangeError("files-not-saved", `Couldn't save ${failures.map((entry) => `${entry.name}: ${fileFailureText(entry)}`).join("; ")}`, undefined, failures);
}

function alreadyReviewed() {
  return new AgentChangeError("already-reviewed", "These suggestions were already reviewed.");
}

export type AgentProposal = {
  id: string;
  pairingId: string;
  agentName: string;
  status: "open" | "applied" | "rejected";
  requests: AgentProposalRequest[];
  createdAt: number;
  updatedAt: number;
  decidedAt?: number;
  result?: AgentProposalResult;
  /** Items the reviewer already settled one at a time. Their suggestions no longer apply or show. */
  decidedItems?: string[];
  /** Requests "Apply all" already dealt with, on a proposal still open for a file that couldn't be saved. */
  settledRequests?: string[];
};

/** One applied batch. `records` holds the before-copy of every row it touched, so it can always be reversed. */
export type AgentChangeEntry = {
  id: string;
  pairingId: string;
  agentName: string;
  requestId?: string;
  proposalId?: string;
  createdAt: number;
  steps: string[];
  records: RecordChange[];
  undoneAt?: number;
  /** What Undo left as it is, in US English for agents. `undoKeptNotes` is the same as data; older entries lack it. */
  undoKept?: string[];
  undoKeptNotes?: UndoKept[];
};

/** What Undo left as it is: data, or US English from entries undone before Keepall kept the data. */
export type KeptNote = UndoKept | string;

export type BackupOutcome = { status: "saved" | "off" } | { status: "failed"; message: string };

export type SubmitResult =
  | { status: "applied"; changeId: string; steps: string[]; notes: string[]; itemId?: string; itemIds?: string[] }
  | { status: "waiting_for_review"; proposalId: string; step: string; notes: string[]; pending: number; itemId?: string; itemIds?: string[] }
  | { status: "nothing_to_do"; step: string; notes: string[] };

function announce(detail: Record<string, unknown>) {
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel(AGENT_CHANGES_CHANNEL);
  channel.postMessage(detail);
  channel.close();
}

function agentTables() {
  const db = getDb();
  return [db.items, db.collections, db.tags, db.agentChanges, db.agentProposals, db.agentFiles];
}

/** The requests a proposal still asks about: all of them, unless "Apply all" left it open for some. */
function waitingRequests(proposal: AgentProposal): AgentProposalRequest[] {
  const settled = new Set(proposal.settledRequests);
  return proposal.requests.filter((entry) => !settled.has(entry.id));
}

/**
 * Settles `requests` and every item in them, except the items in `waiting`: files still to be saved, or that
 * couldn't be. The proposal closes with `result` once no request waits.
 */
function settleRequests(proposal: AgentProposal, requests: readonly AgentProposalRequest[], touched: readonly string[], waiting: ReadonlySet<string>, now: number, result: AgentProposalResult): AgentProposal {
  const items = (request: ChangeRequest) => [...targetIds(request), ...createdItemIds(request)];
  const decided = [...touched, ...requests.flatMap((entry) => items(entry.request))].filter((id) => !waiting.has(id));
  const settled = requests.filter((entry) => !items(entry.request).some((id) => waiting.has(id))).map((entry) => entry.id);
  const next: AgentProposal = {
    ...proposal, updatedAt: now,
    decidedItems: [...new Set([...(proposal.decidedItems ?? []), ...decided])],
    settledRequests: [...new Set([...(proposal.settledRequests ?? []), ...settled])],
  };
  return waitingRequests(next).length ? next : { ...next, status: "applied", decidedAt: now, result };
}

/**
 * Saves planned file items after their plan's records are written, and adds what they created to the change.
 * Runs outside a transaction: saving a file hashes it and makes thumbnails, as Add files does.
 */
async function saveFilesInto(changeId: string | undefined, files: ChangePlan["files"], base: Omit<AgentChangeEntry, "id" | "records" | "steps">, steps: string[], bytesFor: (fileId: string) => Promise<Uint8Array | undefined>) {
  if (!files.length) return { changeId, failed: [] as FileSaveFailure[] };
  const saved = await saveFileItems(files, bytesFor);
  if (!saved.records.length) return { changeId, failed: saved.failed };
  const db = getDb();
  const id = changeId ?? crypto.randomUUID();
  await db.transaction("rw", db.agentChanges, async () => {
    const existing = await db.agentChanges.get(id);
    if (existing) await db.agentChanges.put({ ...existing, records: [...existing.records, ...saved.records] });
    else await db.agentChanges.add({ ...base, id, steps, records: saved.records });
  });
  await pruneJournal();
  return { changeId: id, failed: saved.failed };
}

async function readState(): Promise<LibraryState> {
  const db = getDb();
  const [items, collections, tags] = await Promise.all([db.items.toArray(), db.collections.toArray(), db.tags.toArray()]);
  return { items: items.map((item) => normalizeItem(item)), collections: collections.map((collection) => normalizeCollection(collection)), tags };
}

async function writeRecords(records: readonly RecordChange[]) {
  const db = getDb();
  for (const record of records) {
    const table = record.table === "items" ? db.items : record.table === "collections" ? db.collections : db.tags;
    if (record.after) await (table as typeof db.items).put(record.after as never);
    else await table.delete(record.id);
  }
}

async function pruneJournal() {
  const db = getDb();
  const count = await db.agentChanges.count();
  if (count <= JOURNAL_LIMIT) return;
  const oldest = await db.agentChanges.orderBy("createdAt").limit(count - JOURNAL_LIMIT).primaryKeys();
  await db.agentChanges.bulkDelete(oldest);
}

function summarize(steps: readonly PlannedStep[]) {
  return {
    applied: steps.filter((step) => step.status === "planned").map((step) => step.text),
    notes: steps.flatMap((step) => step.notes),
  };
}

function targetIds(request: ChangeRequest): string[] {
  if ("itemIds" in request) return request.itemIds;
  if (request.kind === "note") return [request.itemId];
  return [];
}

/**
 * Takes one write from an agent. Under "change", a small change applies at once with its before-copy; anything
 * larger, or anything from a "suggest" agent, joins that agent's open proposal for review. Request IDs make retries safe.
 */
export async function submitAgentChange(pairing: AgentPairing, requestId: string, tool: AgentWriteTool, args: Record<string, unknown>, reason?: string): Promise<SubmitResult> {
  const access = pairingAccess(pairing);
  if (access === "read") {
    throw new AgentToolError("This agent has read-only access to Keepall. Ask the user to allow changes in Keepall: Settings, Agents, then try again.");
  }
  const request = withCreatedItemId(parseChangeRequest(tool, args), () => crypto.randomUUID());
  const db = getDb();
  const result = await db.transaction("rw", agentTables(), async (): Promise<SubmitResult> => {
    const previous = await db.agentChanges.where("requestId").equals(requestId).first();
    if (previous) return { status: "applied", changeId: previous.id, steps: previous.steps, notes: [] };
    const open = await db.agentProposals.where("pairingId").equals(pairing.id).filter((proposal) => proposal.status === "open").first();
    const queued = open?.requests.find((entry) => entry.id === requestId);
    if (open && queued) return { status: "waiting_for_review", proposalId: open.id, step: queued.text, notes: [], pending: open.requests.length };

    const state = await readState();
    const now = Date.now();
    const plan = planChanges(state, [{ id: requestId, request }], { now, newId: () => crypto.randomUUID() });
    const [step] = plan.steps;
    if (step.status !== "planned") return { status: "nothing_to_do", step: step.text, notes: step.notes };
    // A save that found the link already saved organizes that one instead; report the item it touches.
    const itemId = createdItemId(request) && plan.created.items.length ? createdItemId(request) : step.itemIds[0];
    const created = createdItemId(request) ? { itemId } : {};

    if (access === "change" && !open && plan.itemsAffected <= DIRECT_CHANGE_LIMIT) {
      await writeRecords(plan.records);
      const changeId = crypto.randomUUID();
      await db.agentChanges.add({ id: changeId, pairingId: pairing.id, agentName: pairing.agentName, requestId, createdAt: now, steps: [step.text], records: plan.records });
      await pruneJournal();
      return { status: "applied", changeId, steps: [step.text], notes: step.notes, ...created };
    }

    const items = new Map(state.items.map((item) => [item.id, item]));
    const seen = Object.fromEntries(targetIds(request).flatMap((id) => (items.has(id) ? [[id, itemFingerprint(items.get(id)!)]] : [])));
    const entry: AgentProposalRequest = { id: requestId, tool, request, text: step.text, summary: step.summary, seen, addedAt: now, ...(reason ? { reason } : {}) };
    const proposal: AgentProposal = open
      ? { ...open, requests: [...open.requests, entry], updatedAt: now }
      : { id: crypto.randomUUID(), pairingId: pairing.id, agentName: pairing.agentName, status: "open", requests: [entry], createdAt: now, updatedAt: now };
    await db.agentProposals.put(proposal);
    return { status: "waiting_for_review", proposalId: proposal.id, step: step.text, notes: step.notes, pending: proposal.requests.length, ...created };
  });
  announce({ type: result.status === "applied" ? "applied" : "proposal", pairingId: pairing.id });
  return result;
}

/** Writes a full backup to the connected folder first, when the user has set one up. The before-copies are kept either way. */
async function backUpFirst(): Promise<BackupOutcome> {
  const settings = await getBackupFolderSettings().catch(() => null);
  if (!settings?.enabled) return { status: "off" };
  try {
    await saveFolderBackup();
    return { status: "saved" };
  } catch (error) {
    return { status: "failed", message: backupFailureMessage(error) };
  }
}

/** Plans a proposal, leaving out every effect on items the reviewer already decided one at a time. */
function planOpenProposal(state: LibraryState, proposal: AgentProposal, options: { now: number; excluded?: readonly string[] }) {
  const inputs = waitingRequests(proposal).map(({ id, request, seen }) => ({ id, request, seen }));
  const newId = () => crypto.randomUUID();
  const decided = new Set(proposal.decidedItems ?? []);
  const keys = decided.size
    ? planChanges(state, inputs, { now: options.now, newId }).steps.flatMap((step) => step.effects).filter((effect) => "itemId" in effect && decided.has(effect.itemId)).map((effect) => effect.key)
    : [];
  return planChanges(state, inputs, { now: options.now, newId, excluded: new Set([...keys, ...(options.excluded ?? [])]) });
}

export type ProposalPreview = {
  proposal: AgentProposal;
  steps: Array<PlannedStep & { reason?: string }>;
  /** Every item the proposal touches as it is now, plus items it would create, keyed by ID. */
  items: Record<string, Item>;
  /** Collection and tag names by ID, including ones the proposal would create, so new items show their organization. */
  names: { collections: Record<string, string>; tags: Record<string, string> };
};

/**
 * Takes files from an agent. Like submitAgentChange: a small batch from a "change" agent saves now, anything else
 * waits for review with its bytes kept in this browser. Retries with the same request ID are safe.
 */
export async function submitAgentFiles(pairing: AgentPairing, requestId: string, args: Record<string, unknown>, reason?: string): Promise<SubmitResult> {
  const access = pairingAccess(pairing);
  if (access === "read") {
    throw new AgentToolError("This agent has read-only access to Keepall. Ask the user to allow changes in Keepall: Settings, Agents, then try again.");
  }
  const { request, payloads } = parseFileArgs(args, () => crypto.randomUUID());
  const db = getDb();
  const now = Date.now();
  type Outcome = { result: SubmitResult } | { plan: ChangePlan; step: ChangePlan["steps"][number] };
  const outcome = await db.transaction("rw", agentTables(), async (): Promise<Outcome> => {
    const previous = await db.agentChanges.where("requestId").equals(requestId).first();
    if (previous) return { result: { status: "applied", changeId: previous.id, steps: previous.steps, notes: [] } as SubmitResult };
    const open = await db.agentProposals.where("pairingId").equals(pairing.id).filter((proposal) => proposal.status === "open").first();
    const queued = open?.requests.find((entry) => entry.id === requestId);
    if (open && queued) return { result: { status: "waiting_for_review", proposalId: open.id, step: queued.text, notes: [], pending: open.requests.length } as SubmitResult };
    const plan = planChanges(await readState(), [{ id: requestId, request }], { now, newId: () => crypto.randomUUID() });
    const [step] = plan.steps;
    if (access === "change" && !open && plan.itemsAffected <= DIRECT_CHANGE_LIMIT) {
      // New collections and tags first, so the files save into them.
      await writeRecords(plan.records);
      return { plan, step };
    }
    await storePendingFiles(requestId, request, payloads);
    const entry: AgentProposalRequest = { id: requestId, tool: "save_file", request, text: step.text, summary: step.summary, seen: {}, addedAt: now, ...(reason ? { reason } : {}) };
    const proposal: AgentProposal = open
      ? { ...open, requests: [...open.requests, entry], updatedAt: now }
      : { id: crypto.randomUUID(), pairingId: pairing.id, agentName: pairing.agentName, status: "open", requests: [entry], createdAt: now, updatedAt: now };
    await db.agentProposals.put(proposal);
    return { result: { status: "waiting_for_review", proposalId: proposal.id, step: step.text, notes: step.notes, pending: proposal.requests.length, itemIds: request.itemIds } as SubmitResult };
  });
  if ("result" in outcome) {
    announce({ type: outcome.result.status === "applied" ? "applied" : "proposal", pairingId: pairing.id });
    return outcome.result;
  }
  const bytes = new Map(payloads.map((payload) => [payload.fileId, payload.bytes]));
  const base = { pairingId: pairing.id, agentName: pairing.agentName, requestId, createdAt: now };
  // The plan's new collections and tags were written already; record them with the files so Undo removes them too.
  const collectionsAndTags = outcome.plan.records.length ? await (async () => {
    const id = crypto.randomUUID();
    await db.agentChanges.add({ ...base, id, steps: [outcome.step.text], records: outcome.plan.records });
    return id;
  })() : undefined;
  const saved = await saveFilesInto(collectionsAndTags, outcome.plan.files, base, [outcome.step.text], async (fileId) => bytes.get(fileId));
  announce({ type: "applied", pairingId: pairing.id });
  if (!saved.changeId || (saved.failed.length === outcome.plan.files.length)) {
    throw new AgentToolError(`Couldn't save ${saved.failed.map((entry) => `${entry.name} (${entry.reason})`).join("; ")}.`);
  }
  return {
    status: "applied", changeId: saved.changeId, steps: [outcome.step.text], itemIds: request.itemIds,
    notes: saved.failed.map((entry) => `Couldn't save ${entry.name}: ${entry.reason}`),
  };
}

/** Plans a proposal against the library as it is now, without writing, so the reviewer sees exactly what applies. */
export async function previewAgentProposal(proposalId: string): Promise<ProposalPreview | null> {
  const db = getDb();
  return db.transaction("r", [db.items, db.collections, db.tags, db.agentProposals, db.assets, db.documentAssets, db.videoAssets], async () => {
    const proposal = await db.agentProposals.get(proposalId);
    if (!proposal) return null;
    const state = await readState();
    const now = Date.now();
    const plan = planOpenProposal(state, proposal, { now });
    const current = new Map(state.items.map((item) => [item.id, item]));
    const items: Record<string, Item> = {};
    for (const step of plan.steps) {
      for (const effect of step.effects) {
        if (!("itemId" in effect)) continue;
        const created = plan.records.find((record) => record.table === "items" && record.id === effect.itemId && !record.before);
        const item = created?.after ?? current.get(effect.itemId);
        if (item) items[effect.itemId] = item as Item;
      }
    }
    for (const file of plan.files) {
      // Saved before and undone: saving again brings that copy back, so show it rather than the waiting file.
      const trashed = current.get(file.item.id);
      items[file.item.id] = trashed?.deletedAt !== undefined && await hasOriginals(trashed) ? restoreFileItem(trashed, file, now) : file.item;
    }
    const reasons = new Map(proposal.requests.map((entry) => [entry.id, entry.reason]));
    const names = {
      collections: Object.fromEntries(state.collections.map((row) => [row.id, row.name])),
      tags: Object.fromEntries(state.tags.map((row) => [row.id, row.name])),
    };
    for (const record of plan.records) {
      if (record.table !== "items" && record.after) names[record.table][record.id] = record.after.name;
    }
    return { proposal, steps: plan.steps.map((step) => ({ ...step, reason: reasons.get(step.id) })), items, names };
  });
}

/**
 * Applies a proposal as one change, re-planned against the library as it is now, leaving out unticked effects. A file
 * that can't be saved stays up for review with its bytes, alone; everything else is settled.
 */
export async function applyAgentProposal(proposalId: string, excludedKeys: readonly string[] = []): Promise<AgentProposalResult> {
  const backup = await backUpFirst();
  const db = getDb();
  const result = await db.transaction("rw", agentTables(), async () => {
    const proposal = await db.agentProposals.get(proposalId);
    if (!proposal || proposal.status !== "open") throw alreadyReviewed();
    const now = Date.now();
    const plan = planOpenProposal(await readState(), proposal, { now, excluded: excludedKeys });
    const { applied } = summarize(plan.steps);
    const skipped = plan.steps.filter((step) => step.status !== "planned" || step.issues.length).map((step) => skippedStep(step.summary,
      step.status === "excluded" ? { kind: "notChosen" }
        : step.issues.length ? { kind: "issues", issues: step.issues }
          : step.status === "unchanged" ? { kind: "alreadyDone" } : { kind: "skipped" }));
    let changeId: string | undefined;
    if (plan.records.length) {
      changeId = crypto.randomUUID();
      await writeRecords(plan.records);
      await db.agentChanges.add({ id: changeId, pairingId: proposal.pairingId, agentName: proposal.agentName, proposalId, createdAt: now, steps: applied, records: plan.records });
      await pruneJournal();
    }
    const outcome: AgentProposalResult = { applied, skipped, changeId, backup, effects: plan.steps.reduce((total, step) => total + step.effects.length, 0) };
    // Files save after this transaction. Until they have, they keep the proposal open, so a crash loses none.
    const touched = plan.steps.flatMap((step) => step.effects.flatMap((effect) => ("itemId" in effect ? [effect.itemId] : [])));
    await db.agentProposals.put(settleRequests(proposal, proposal.requests, touched, new Set(plan.files.map((file) => file.item.id)), now, outcome));
    return { outcome, plan, proposal, now };
  });
  // Files save after the rest is written, through Add files' functions, then join the same change.
  const { plan, proposal, now } = result;
  let outcome = result.outcome;
  if (plan.files.length) {
    const saved = await saveFilesInto(outcome.changeId, plan.files, { pairingId: proposal.pairingId, agentName: proposal.agentName, proposalId, createdAt: now }, outcome.applied, pendingBytes);
    const failed = saved.failed.map((failure) => skippedStep({ kind: "saveNamed", names: failure.name }, { kind: "saveFailed", failure }));
    outcome = { ...outcome, changeId: saved.changeId, skipped: [...outcome.skipped, ...failed] };
    const unsaved = new Set(saved.failed.flatMap((failure) => failure.itemId ?? []));
    await db.transaction("rw", db.agentProposals, async () => {
      // Read again: the agent may have suggested more meanwhile, and that isn't settled.
      const current = await db.agentProposals.get(proposalId);
      if (current?.status === "open") await db.agentProposals.put(settleRequests(current, proposal.requests, [], unsaved, Date.now(), outcome));
    });
  }
  await cleanUpReviewedFiles();
  announce({ type: "applied", proposalId });
  return outcome;
}

/**
 * Marks one item decided, and closes the proposal once nothing in it is left to decide. Returns how much is. Call
 * inside a transaction on agentTables().
 */
async function markItemDecided(proposalId: string, itemId: string, now: number): Promise<number> {
  const db = getDb();
  const proposal = await db.agentProposals.get(proposalId);
  if (!proposal || proposal.status !== "open") return 0;
  const decided = { ...proposal, decidedItems: [...new Set([...(proposal.decidedItems ?? []), itemId])], updatedAt: now };
  const remaining = planOpenProposal(await readState(), decided, { now }).steps.reduce((total, step) => total + step.effects.length, 0);
  await db.agentProposals.put(remaining ? decided : {
    ...decided, status: "applied", decidedAt: now, result: { applied: [], skipped: [], backup: { status: "off" }, effects: 0 },
  });
  return remaining;
}

/**
 * Applies the reviewer's decision for one item as its own change, with a before-copy like any agent change, and
 * marks the item decided. A file that can't be saved isn't decided, so it can be tried again. The proposal closes
 * once nothing in it is left to decide.
 */
export async function applyAgentItemDecision(proposalId: string, itemId: string, decision: ItemDecision): Promise<{ changeId?: string; remaining: number }> {
  const db = getDb();
  const result = await db.transaction("rw", agentTables(), async () => {
    const proposal = await db.agentProposals.get(proposalId);
    if (!proposal || proposal.status !== "open") throw alreadyReviewed();
    const state = await readState();
    const item = state.items.find((entry) => entry.id === itemId && entry.deletedAt === undefined);
    const creating = item ? undefined : proposal.requests.find((entry) => createdItemIds(entry.request).includes(itemId));
    if (!item && !creating) throw new AgentChangeError("item-gone", "This item is no longer in your library.");
    const now = Date.now();
    // A new item is saved with the reviewer's collection and tags; "Move to Trash" on it means don't save it.
    const requests = item ? decisionRequests(item, decision, nameIndex(state.tags, state.collections).tags)
      : decision.trash ? [] : [savingRequest(creating!.request, decision)];
    // A file request can make several items; this decision saves only this one.
    const others = creating?.request.kind === "save_file" ? creating.request.itemIds.filter((id) => id !== itemId) : [];
    const excluded = new Set(others.map((id) => effectKeys.create(`${itemId}:0`, id)));
    const plan = planChanges(state, requests.map((request, index) => ({ id: `${itemId}:${index}`, request })), { now, newId: () => crypto.randomUUID(), excluded });
    let changeId: string | undefined;
    if (plan.records.length) {
      changeId = crypto.randomUUID();
      await writeRecords(plan.records);
      await db.agentChanges.add({ id: changeId, pairingId: proposal.pairingId, agentName: proposal.agentName, proposalId, createdAt: now, steps: summarize(plan.steps).applied, records: plan.records });
      await pruneJournal();
    }
    // A file is decided once it's saved, below.
    const remaining = plan.files.length ? 0 : await markItemDecided(proposalId, itemId, now);
    return { changeId, remaining, plan, proposal, now, steps: summarize(plan.steps).applied };
  });
  let { changeId, remaining } = result;
  if (result.plan.files.length) {
    const saved = await saveFilesInto(changeId, result.plan.files, { pairingId: result.proposal.pairingId, agentName: result.proposal.agentName, proposalId, createdAt: result.now }, result.steps, pendingBytes);
    if (saved.failed.length) throw filesNotSaved(saved.failed);
    changeId = saved.changeId;
    remaining = await db.transaction("rw", agentTables(), () => markItemDecided(proposalId, itemId, Date.now()));
  }
  await cleanUpReviewedFiles();
  announce({ type: "applied", proposalId });
  return { changeId, remaining };
}

/** A saving request with the reviewer's organization in place of the agent's. */
function savingRequest(request: ChangeRequest, decision: ItemDecision): ChangeRequest {
  const organization = { collection: decision.collection ?? undefined, tags: decision.tags };
  if (request.kind === "save_note") return { ...request, ...organization, ...(decision.note !== null ? { text: decision.note } : {}) };
  if (request.kind === "save_link" || request.kind === "save_file") return { ...request, ...organization, ...(decision.note !== null ? { note: decision.note } : {}) };
  return request;
}

/** Undoes one item's decision and puts the item back up for review. */
export async function reopenAgentItem(proposalId: string, itemId: string, changeId?: string): Promise<{ kept: string[]; keptNotes: KeptNote[] }> {
  const undo = changeId ? await undoAgentChange(changeId) : { restored: 0, kept: [], keptNotes: [] };
  const db = getDb();
  await db.transaction("rw", db.agentProposals, db.items, async () => {
    const proposal = await db.agentProposals.get(proposalId);
    if (!proposal) return;
    // Undo restored the item, so the suggestions hold again; record what they now see.
    const row = await db.items.get(itemId);
    const fingerprint = row ? itemFingerprint(normalizeItem(row)) : undefined;
    const requests = proposal.requests.map((entry) => (fingerprint !== undefined && entry.seen[itemId] !== undefined ? { ...entry, seen: { ...entry.seen, [itemId]: fingerprint } } : entry));
    await db.agentProposals.put({ ...proposal, requests, status: "open", decidedAt: undefined, settledRequests: undefined, decidedItems: (proposal.decidedItems ?? []).filter((id) => id !== itemId), updatedAt: Date.now() });
  });
  announce({ type: "reopened", proposalId });
  return { kept: undo.kept, keptNotes: undo.keptNotes };
}

export async function rejectAgentProposal(proposalId: string): Promise<void> {
  const db = getDb();
  await db.transaction("rw", db.agentProposals, async () => {
    const proposal = await db.agentProposals.get(proposalId);
    if (!proposal || proposal.status !== "open") return;
    const now = Date.now();
    const skipped = waitingRequests(proposal).map((entry): SkippedStep => ({ text: entry.text, reason: "Declined", ...(entry.summary ? { summary: entry.summary } : {}), why: { kind: "declined" } }));
    await db.agentProposals.put({ ...proposal, status: "rejected", decidedAt: now, updatedAt: now, result: { applied: [], skipped, backup: { status: "off" } } });
  });
  await cleanUpReviewedFiles();
  announce({ type: "rejected", proposalId });
}

/**
 * Reverses one applied change using its before-copies. Rows edited since are left alone and reported: `kept` in
 * US English for agents, `keptNotes` for people.
 */
export async function undoAgentChange(changeId: string): Promise<{ restored: number; kept: string[]; keptNotes: KeptNote[] }> {
  const db = getDb();
  const result = await db.transaction("rw", agentTables(), async () => {
    const entry = await db.agentChanges.get(changeId);
    if (!entry) throw new AgentChangeError("change-not-found", `No change has the ID ${changeId}. Call check_changes for recent change IDs.`, changeId);
    if (entry.undoneAt) return { restored: 0, kept: entry.undoKept ?? [], keptNotes: entry.undoKeptNotes ?? entry.undoKept ?? [] };
    const now = Date.now();
    const undo = planUndo(entry.records, await readState(), now);
    await writeRecords(undo.records);
    await db.agentChanges.put({ ...entry, undoneAt: now, undoKept: undo.kept, undoKeptNotes: undo.keptNotes });
    return { restored: undo.restored, kept: undo.kept, keptNotes: undo.keptNotes };
  });
  announce({ type: "undone", changeId });
  return result;
}

/** Proposals waiting for review, oldest first, each with the requests it still asks about. */
export async function listOpenProposals(): Promise<AgentProposal[]> {
  const open = await getDb().agentProposals.where("status").equals("open").toArray();
  return open.sort((left, right) => left.createdAt - right.createdAt).map((proposal) => ({ ...proposal, requests: waitingRequests(proposal) }));
}

/** Every change applied from one suggestion, oldest first: items applied one at a time, then the rest at once. */
export async function listProposalChanges(proposalId: string): Promise<AgentChangeEntry[]> {
  const entries = await getDb().agentChanges.filter((entry) => entry.proposalId === proposalId).toArray();
  return entries.sort((left, right) => left.createdAt - right.createdAt);
}

export async function getAgentProposal(proposalId: string): Promise<AgentProposal | undefined> {
  return getDb().agentProposals.get(proposalId);
}

export async function listAgentChanges(limit = 30): Promise<AgentChangeEntry[]> {
  return getDb().agentChanges.orderBy("createdAt").reverse().limit(limit).toArray();
}

/** What an agent should know about its own changes: what waits for review, what was decided, and what it can undo. */
export async function agentChangeStatus(pairingId: string) {
  const db = getDb();
  const [proposals, changes] = await Promise.all([
    db.agentProposals.where("pairingId").equals(pairingId).toArray(),
    db.agentChanges.where("pairingId").equals(pairingId).toArray(),
  ]);
  const open = proposals.find((proposal) => proposal.status === "open");
  const decided = proposals.filter((proposal) => proposal.status !== "open").sort((left, right) => (right.decidedAt ?? 0) - (left.decidedAt ?? 0)).slice(0, 3);
  const recent = changes.sort((left, right) => right.createdAt - left.createdAt).slice(0, 10);
  return { open: open && { ...open, requests: waitingRequests(open) }, decided, recent };
}
