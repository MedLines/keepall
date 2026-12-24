import {
  AgentChangeError, createdItemId, createdItemIds, DIRECT_CHANGE_LIMIT, fileFailureText, itemFingerprint, parseChangeRequest, planChanges, planUndo, restoreFileItem, stepText, withCreatedItemId, type AgentWriteTool,
  type ChangeRequest, type FileSaveFailure, type LibraryState, type PlannedStep, type RecordChange, type UndoKept,
} from "@/domain/agent-changes";
import type { Item } from "@/domain/item";
import { decisionRequests, shownItem, type ItemDecision } from "@/domain/agent-review";
import type { ChangePlan } from "@/domain/agent-changes";
import { nameIndex } from "@/domain/agent-tools";
import { AgentToolError } from "@/domain/agent-tools";
import { normalizeCollection } from "@/domain/collection";
import { normalizeItem } from "@/domain/item";
import { pairingAccess, type AgentPairing } from "./agent-pairings";
import { getBackupFolderSettings, saveFolderBackup, backupFailureMessage } from "./backup-settings";
import { getDb } from "./db";
import { changedNotePictureIds, deleteUnreferencedAssets, replacedPictureIds } from "./items";
import { cleanUpReviewedFiles, hasOriginals, parseFileArgs, pendingBytes, saveFileItems, storePendingFiles, whileSavingFiles } from "./agent-files";
import {
  awaitsDecision, closeProposal, currentShape, decidedElsewhere, isAccepted, itemDecisions, partsOf, requestFor, requestItems, skippedStep, waitingRequests, withDecision, withoutDecisions,
  type AgentProposal, type AgentProposalRequest, type AgentProposalResult, type BackupOutcome, type ProposalDecision,
} from "./agent-proposals";

export { skipReasonText } from "./agent-proposals";
export type { AgentProposal, AgentProposalRequest, AgentProposalResult, BackupOutcome, SkippedStep, SkipReason } from "./agent-proposals";

/** Same-origin contexts announce agent changes here: settings refreshes, and open libraries reload. */
export const AGENT_CHANGES_CHANNEL = "keepall-agent-changes";
const JOURNAL_LIMIT = 200;

/** The error for files that didn't save. */
export function filesNotSaved(failures: readonly FileSaveFailure[]) {
  return new AgentChangeError("files-not-saved", `Couldn't save ${failures.map((entry) => `${entry.name}: ${fileFailureText(entry)}`).join("; ")}`, undefined, failures);
}

function alreadyReviewed() {
  return new AgentChangeError("already-reviewed", "These suggestions were already reviewed.");
}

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
  return [db.items, db.collections, db.tags, db.agentChanges, db.agentProposals, db.agentFiles, db.assets, db.thumbnails];
}

async function readProposal(proposalId: string): Promise<AgentProposal | undefined> {
  const stored = await getDb().agentProposals.get(proposalId);
  return stored && currentShape(stored);
}

async function openProposalOf(pairingId: string): Promise<AgentProposal | undefined> {
  const stored = await getDb().agentProposals.where("pairingId").equals(pairingId).filter((proposal) => proposal.status === "open").first();
  return stored && currentShape(stored);
}

/** The planned steps that applied, once their files are saved. One that saved only some names those; one that saved none is left out. */
function appliedSteps(plan: ChangePlan, isSaved: (itemId: string) => boolean): string[] {
  return plan.steps.filter((step) => step.status === "planned").flatMap((step) => {
    const files = plan.files.filter((file) => file.stepId === step.id);
    const saved = files.filter((file) => isSaved(file.item.id));
    if (saved.length === files.length) return [step.text];
    return saved.length ? [stepText({ kind: "saveNamed", names: saved.flatMap((entry) => entry.files.map((file) => file.name)).join(", ") })] : [];
  });
}

/**
 * Saves planned file items after their plan's records are written, and adds what they created to the change, whose
 * steps then say what was saved.
 * Runs outside a transaction: saving a file hashes it and makes thumbnails, as Add files does.
 */
async function saveFilesInto(changeId: string | undefined, files: ChangePlan["files"], base: Omit<AgentChangeEntry, "id" | "records" | "steps">, stepsAfter: (failed: readonly FileSaveFailure[]) => string[], bytesFor: (fileId: string) => Promise<Uint8Array | undefined>) {
  if (!files.length) return { changeId, failed: [] as FileSaveFailure[] };
  const saved = await saveFileItems(files, bytesFor);
  if (!saved.records.length && !changeId) return { changeId, failed: saved.failed };
  const steps = stepsAfter(saved.failed);
  const db = getDb();
  const id = changeId ?? crypto.randomUUID();
  await db.transaction("rw", db.agentChanges, async () => {
    const existing = await db.agentChanges.get(id);
    if (existing) await db.agentChanges.put({ ...existing, steps: steps.length ? steps : existing.steps, records: [...existing.records, ...saved.records] });
    else if (saved.records.length) await db.agentChanges.add({ ...base, id, steps, records: saved.records });
  });
  await pruneJournal();
  return { changeId: id, failed: saved.failed };
}

async function readState(): Promise<LibraryState> {
  const db = getDb();
  const [items, collections, tags, pictureIds] = await Promise.all([db.items.toArray(), db.collections.toArray(), db.tags.toArray(), db.assets.toCollection().primaryKeys()]);
  return { items: items.map((item) => normalizeItem(item)), collections: collections.map((collection) => normalizeCollection(collection)), tags, pictureIds: new Set(pictureIds) };
}

async function writeRecords(records: readonly RecordChange[]) {
  const db = getDb();
  for (const record of records) {
    const table = record.table === "items" ? db.items : record.table === "collections" ? db.collections : db.tags;
    if (record.after) await (table as typeof db.items).put(record.after as never);
    else await table.delete(record.id);
  }
}

/** Drops the oldest changes over the limit, with the pictures only their Undo still needed. */
async function pruneJournal() {
  const db = getDb();
  await db.transaction("rw", agentTables(), async () => {
    const count = await db.agentChanges.count();
    if (count <= JOURNAL_LIMIT) return;
    const oldest = await db.agentChanges.orderBy("createdAt").limit(count - JOURNAL_LIMIT).toArray();
    await db.agentChanges.bulkDelete(oldest.map((entry) => entry.id));
    await deleteUnreferencedAssets(oldest.flatMap((entry) => replacedPictureIds(entry.records)));
  });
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
 * larger, or anything from a "suggest" agent, joins that agent's open proposal for review. So does a small change while
 * the reviewer still has something to decide there, which keeps an agent's changes in order. Request IDs make retries safe.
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
    const open = await openProposalOf(pairing.id);
    const again = answerAgain(open, requestId);
    if (again) return again;

    const state = await readState();
    const now = Date.now();
    const plan = planChanges(state, [{ id: requestId, request }], { now, newId: () => crypto.randomUUID() });
    const [step] = plan.steps;
    if (step.status !== "planned") return { status: "nothing_to_do", step: step.text, notes: step.notes };
    // A save that found the link already saved organizes that one instead; report the item it touches.
    const itemId = createdItemId(request) && plan.created.items.length ? createdItemId(request) : step.itemIds[0];
    const created = createdItemId(request) ? { itemId } : {};

    if (access === "change" && !(open && awaitsDecision(open)) && plan.itemsAffected <= DIRECT_CHANGE_LIMIT) {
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
    return { status: "waiting_for_review", proposalId: proposal.id, step: step.text, notes: step.notes, pending: waitingRequests(proposal).length, ...created };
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

/** Plans what still waits for a decision in a proposal, or some of it. */
function planOpenProposal(state: LibraryState, proposal: AgentProposal, options: { now: number; excluded?: readonly string[]; waiting?: readonly AgentProposalRequest[] }) {
  const inputs = (options.waiting ?? waitingRequests(proposal)).map((entry) => ({ id: entry.id, request: entry.request, seen: entry.seen, settled: decidedElsewhere(proposal, entry) }));
  return planChanges(state, inputs, { now: options.now, newId: () => crypto.randomUUID(), excluded: new Set(options.excluded) });
}

/** What waits among the requests the reviewer was shown. One that arrived since isn't theirs to decide yet. */
function shownRequests(proposal: AgentProposal, shown: readonly string[] | undefined): AgentProposalRequest[] {
  return waitingRequests(proposal).filter((entry) => !shown || shown.includes(entry.id));
}

/** Requests that still hold after `records` are written: the reviewer's own decision isn't a change behind their back. */
function carrySeen(requests: readonly AgentProposalRequest[], records: readonly RecordChange[]): AgentProposalRequest[] {
  const changed = new Map(records.flatMap((record) => (record.table === "items" && record.before ? [[record.id, { before: itemFingerprint(record.before), after: itemFingerprint(record.after) }] as const] : [])));
  return requests.map((entry) => ({ ...entry, seen: Object.fromEntries(Object.entries(entry.seen).map(([id, saw]) => [id, saw === changed.get(id)?.before ? changed.get(id)!.after : saw])) }));
}

/** Requests that hold for an item as it is now, once the reviewer decides about it again. */
function seenAgain(requests: readonly AgentProposalRequest[], item: Item): AgentProposalRequest[] {
  return requests.map((entry) => (entry.seen[item.id] === undefined ? entry : { ...entry, seen: { ...entry.seen, [item.id]: itemFingerprint(item) } }));
}

/** The answer to a request its agent sent before, while the proposal it joined is open. */
function answerAgain(open: AgentProposal | undefined, requestId: string): SubmitResult | undefined {
  const queued = open?.requests.find((entry) => entry.id === requestId);
  if (!open || !queued) return undefined;
  const waiting = waitingRequests(open);
  if (waiting.some((entry) => entry.id === requestId)) return { status: "waiting_for_review", proposalId: open.id, step: queued.text, notes: [], pending: waiting.length };
  return { status: "nothing_to_do", step: queued.text, notes: ["The user already reviewed this suggestion. Call check_changes to see what they decided."] };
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
    const open = await openProposalOf(pairing.id);
    const again = answerAgain(open, requestId);
    if (again) return { result: again };
    const plan = planChanges(await readState(), [{ id: requestId, request }], { now, newId: () => crypto.randomUUID() });
    const [step] = plan.steps;
    if (access === "change" && !(open && awaitsDecision(open)) && plan.itemsAffected <= DIRECT_CHANGE_LIMIT) {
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
    return { result: { status: "waiting_for_review", proposalId: proposal.id, step: step.text, notes: step.notes, pending: waitingRequests(proposal).length, itemIds: request.itemIds } as SubmitResult };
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
  const saved = await saveFilesInto(collectionsAndTags, outcome.plan.files, base, () => [outcome.step.text], async (fileId) => bytes.get(fileId));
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
    const proposal = await readProposal(proposalId);
    if (!proposal) return null;
    const state = await readState();
    const now = Date.now();
    const plan = planOpenProposal(state, proposal, { now });
    const current = new Map(state.items.map((item) => [item.id, item]));
    const items: Record<string, Item> = {};
    for (const step of plan.steps) {
      for (const effect of step.effects) {
        if (!("itemId" in effect)) continue;
        const created = plan.records.find((record) => record.table === "items" && record.id === effect.itemId && (!record.before || (record.before as Item).deletedAt !== undefined));
        const item = created?.after ?? current.get(effect.itemId);
        if (item) items[effect.itemId] = item as Item;
      }
    }
    for (const file of plan.files) {
      // Saved before and undone: saving again brings that copy back, so show it rather than the waiting file. One the user
      // took out of Trash again shows as it is.
      const earlier = current.get(file.item.id);
      if (earlier && earlier.deletedAt === undefined) items[file.item.id] = earlier;
      else items[file.item.id] = earlier && await hasOriginals(earlier) ? restoreFileItem(earlier, file, now) : file.item;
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
 * that can't be saved stays up for review with its bytes, alone; everything else that waited is settled. Returns what
 * this call did; the proposal's own result, once it closes, covers every decision. `shown` lists the requests the
 * reviewer saw: one that arrives while the backup runs stays up for review.
 */
export async function applyAgentProposal(proposalId: string, excludedKeys: readonly string[] = [], shown?: readonly string[]): Promise<AgentProposalResult> {
  const backup = await backUpFirst();
  const outcome = await whileSavingFiles(() => applyWaiting(proposalId, excludedKeys, shown, backup));
  announce({ type: "applied", proposalId });
  return outcome;
}

async function applyWaiting(proposalId: string, excludedKeys: readonly string[], shown: readonly string[] | undefined, backup: BackupOutcome): Promise<AgentProposalResult> {
  const db = getDb();
  const { plan, proposal, now, decision } = await db.transaction("rw", agentTables(), async () => {
    const proposal = await readProposal(proposalId);
    if (!proposal || proposal.status !== "open") throw alreadyReviewed();
    const now = Date.now();
    const waiting = shownRequests(proposal, shown);
    if (!waiting.length) throw alreadyReviewed();
    const plan = planOpenProposal(await readState(), proposal, { now, excluded: excludedKeys, waiting });
    const skipped = plan.steps.filter((step) => step.status !== "planned" || step.issues.length).map((step) => skippedStep(step.summary,
      step.status === "excluded" ? { kind: "notChosen" }
        : step.issues.length ? { kind: "issues", issues: step.issues }
          : step.status === "unchanged" ? { kind: "alreadyDone" } : { kind: "skipped" }));
    let changeId: string | undefined;
    if (plan.records.length) {
      changeId = crypto.randomUUID();
      await writeRecords(plan.records);
      await db.agentChanges.add({ id: changeId, pairingId: proposal.pairingId, agentName: proposal.agentName, proposalId, createdAt: now, steps: summarize(plan.steps).applied, records: plan.records });
      await pruneJournal();
    }
    // Files save after this transaction. Until they have, they aren't decided and keep the proposal open, so a crash loses none.
    const saving = plan.files.map((file) => file.item.id);
    const decision: ProposalDecision = {
      id: crypto.randomUUID(), kind: "all", parts: partsOf(waiting, saving), applied: appliedSteps(plan, () => false), skipped, changeId, backup,
      effects: plan.steps.reduce((total, step) => total + step.effects.length, 0) - saving.length,
    };
    const decided = withDecision({ ...proposal, requests: carrySeen(proposal.requests, plan.records), updatedAt: now, unsaved: [...new Set([...(proposal.unsaved ?? []), ...saving])] }, decision);
    await db.agentProposals.put(waitingRequests(decided).length ? decided : closeProposal(decided, now));
    return { plan, proposal, now, decision };
  });
  const outcome = ({ applied, skipped, changeId, effects }: ProposalDecision): AgentProposalResult => ({ applied, skipped, changeId, backup, effects });
  if (!plan.files.length) return outcome(decision);

  // Files save after the rest is written, through Add files' functions, then join the same change.
  const failedIds = (failed: readonly FileSaveFailure[]) => new Set(failed.map((failure) => failure.itemId));
  const base = { pairingId: proposal.pairingId, agentName: proposal.agentName, proposalId, createdAt: now };
  const { changeId, failed } = await saveFilesInto(decision.changeId, plan.files, base, (failures) => appliedSteps(plan, (id) => !failedIds(failures).has(id)), pendingBytes);
  const unsaved = failedIds(failed);
  const failures = failed.map((failure) => skippedStep({ kind: "saveNamed", names: failure.name }, { kind: "saveFailed", failure }));
  return db.transaction("rw", db.agentProposals, async () => {
    // Read again: meanwhile the agent may have suggested more, and the reviewer declined or decided some of this in another tab.
    const current = await readProposal(proposalId);
    const saved = plan.files.filter((file) => !unsaved.has(file.item.id) && !(current && isAccepted(current, [{ requestId: file.stepId, items: [file.item.id] }])));
    const savedIds = saved.map((file) => file.item.id);
    const settled: ProposalDecision = {
      ...decision, changeId, applied: appliedSteps(plan, (id) => savedIds.includes(id)), skipped: [...decision.skipped, ...failures],
      parts: [...decision.parts, ...saved.map((file) => ({ requestId: file.stepId, items: [file.item.id] }))], effects: (decision.effects ?? 0) + saved.length,
    };
    if (current) {
      const later = Date.now();
      const next = withDecision({ ...current, updatedAt: later }, settled);
      await db.agentProposals.put(current.status === "open" && waitingRequests(next).length ? next : closeProposal(next, later));
    }
    return outcome(settled);
  });
}

/** What the reviewer saw when they decided about one item: the requests, and the item as `shownItem` describes it. */
export type ShownItem = { requests: readonly string[]; item: string };

/**
 * Records a decision about one item, and closes the proposal once nothing in it is left to decide. Returns how much is.
 * Call inside a transaction on agentTables().
 */
async function recordItemDecision(proposalId: string, decision: ProposalDecision, now: number): Promise<number> {
  const current = await readProposal(proposalId);
  if (!current) return 0;
  // Another tab may have saved the same file meanwhile: it's in the record once, and Undo in either takes it back.
  const next = withDecision({ ...current, updatedAt: now }, isAccepted(current, decision.parts) ? { ...decision, applied: [] } : decision);
  // Declined while the item's file was being saved: it stays closed, and says the file was saved.
  const remaining = current.status === "open" ? planOpenProposal(await readState(), next, { now }).steps.reduce((total, step) => total + step.effects.length, 0) : 0;
  await getDb().agentProposals.put(remaining ? next : closeProposal(next, now));
  return remaining;
}

/**
 * Applies the reviewer's decision for one item as its own change, with a before-copy like any agent change, and
 * settles what was suggested about that item so far. A file that can't be saved isn't decided, so it can be tried
 * again. The proposal closes once nothing in it is left to decide. When the item isn't as `shown` any more, nothing is
 * written, and a suggestion that arrived since stays up for review.
 */
export async function applyAgentItemDecision(proposalId: string, itemId: string, decision: ItemDecision, shown?: ShownItem): Promise<{ changeId?: string; remaining: number }> {
  const result = await whileSavingFiles(() => applyToItem(proposalId, itemId, decision, shown));
  announce({ type: "applied", proposalId });
  return result;
}

async function applyToItem(proposalId: string, itemId: string, decision: ItemDecision, shown: ShownItem | undefined): Promise<{ changeId?: string; remaining: number }> {
  const db = getDb();
  const result = await db.transaction("rw", agentTables(), async () => {
    const proposal = await readProposal(proposalId);
    if (!proposal || proposal.status !== "open") throw alreadyReviewed();
    const state = await readState();
    const item = state.items.find((entry) => entry.id === itemId && entry.deletedAt === undefined);
    const names = nameIndex(state.tags, state.collections);
    const waiting = shownRequests(proposal, shown?.requests);
    const creating = item ? undefined : waiting.find((entry) => createdItemIds(entry.request).includes(itemId));
    if (!item && !creating) throw new AgentChangeError("item-gone", "This item is no longer in your library.");
    const now = Date.now();
    // Saving a link that's in the library already is about that item too, though the request doesn't name it.
    const touching = new Set(planOpenProposal(state, proposal, { now, waiting }).steps.filter((step) => step.effects.some((effect) => "itemId" in effect && effect.itemId === itemId)).map((step) => step.id));
    const parts = waiting.flatMap((entry) => (requestItems(entry.request).includes(itemId) ? [{ requestId: entry.id, items: [itemId] }] : touching.has(entry.id) ? [{ requestId: entry.id }] : []));
    if (!parts.length) throw alreadyReviewed();
    if (item && shown && shownItem(item, names) !== shown.item) {
      // The suggestions hold for the item as it is now, so the review can show it again to decide.
      await db.agentProposals.put({ ...proposal, requests: seenAgain(proposal.requests, item) });
      return null;
    }
    // A new item is saved with the reviewer's collection and tags; "Move to Trash" on it means don't save it.
    // A file request can make several items; this decision saves only this one.
    const requests = item ? decisionRequests(item, decision, names.tags)
      : decision.trash ? [] : [savingRequest(requestFor(creating!.request, [itemId]), decision)];
    const plan = planChanges(state, requests.map((request, index) => ({ id: `${itemId}:${index}`, request })), { now, newId: () => crypto.randomUUID() });
    const steps = summarize(plan.steps).applied;
    let changeId: string | undefined;
    if (plan.records.length) {
      changeId = crypto.randomUUID();
      await writeRecords(plan.records);
      await db.agentChanges.add({ id: changeId, pairingId: proposal.pairingId, agentName: proposal.agentName, proposalId, createdAt: now, steps, records: plan.records });
      await pruneJournal();
    }
    const decided: ProposalDecision = {
      // Nothing applied means the reviewer left all of it out, such as "Don't save".
      id: crypto.randomUUID(), kind: steps.length ? "item" : "declined", itemId, parts, applied: steps, skipped: [], changeId, effects: plan.steps.reduce((total, step) => total + step.effects.length, 0),
    };
    // A file is decided once it's saved, below.
    const unsaved = plan.files.length ? [...new Set([...(proposal.unsaved ?? []), itemId])] : proposal.unsaved;
    await db.agentProposals.put({ ...proposal, requests: carrySeen(proposal.requests, plan.records), unsaved, updatedAt: now });
    let remaining = 0;
    if (!plan.files.length) remaining = await recordItemDecision(proposalId, decided, now);
    return { remaining, plan, proposal, now, decided };
  });
  if (!result) throw new AgentChangeError("item-changed", "This item changed after the review showed it, so nothing was applied.");
  const { plan, proposal, now, decided } = result;
  if (!plan.files.length) return { changeId: decided.changeId, remaining: result.remaining };
  const base = { pairingId: proposal.pairingId, agentName: proposal.agentName, proposalId, createdAt: now };
  const { changeId, failed } = await saveFilesInto(decided.changeId, plan.files, base, (failures) => (failures.length ? [] : decided.applied), pendingBytes);
  if (failed.length) throw filesNotSaved(failed);
  const remaining = await db.transaction("rw", agentTables(), () => recordItemDecision(proposalId, { ...decided, changeId }, Date.now()));
  return { changeId, remaining };
}

/** A saving request with the reviewer's organization in place of the agent's. */
function savingRequest(request: ChangeRequest, decision: ItemDecision): ChangeRequest {
  const organization = { collection: decision.collection ?? undefined, tags: decision.tags };
  if (request.kind === "save_note") return { ...request, ...organization, ...(decision.note !== null ? { text: decision.note } : {}) };
  if (request.kind === "save_link" || request.kind === "save_file") return { ...request, ...organization, ...(decision.note !== null ? { note: decision.note } : {}) };
  return request;
}

/** Undoes one item's decision and puts what it settled back up for review. Other decisions stand. */
export async function reopenAgentItem(proposalId: string, itemId: string, changeId?: string): Promise<{ kept: string[]; keptNotes: KeptNote[] }> {
  const db = getDb();
  const found = await readProposal(proposalId);
  const undone = found ? itemDecisions(found, itemId, changeId) : [];
  const undo = { kept: [] as string[], keptNotes: [] as KeptNote[] };
  for (const id of new Set([changeId, ...undone.map((decision) => decision.changeId)])) {
    if (!id) continue;
    const { kept, keptNotes } = await undoAgentChange(id);
    undo.kept.push(...kept);
    undo.keptNotes.push(...keptNotes);
  }
  await db.transaction("rw", db.agentProposals, db.items, async () => {
    const proposal = await readProposal(proposalId);
    if (!proposal) return;
    // Undo restored the item, so the suggestions hold again; record what they now see.
    const row = await db.items.get(itemId);
    const requests = row ? seenAgain(proposal.requests, normalizeItem(row)) : proposal.requests;
    await db.agentProposals.put(withoutDecisions({ ...proposal, requests }, itemDecisions(proposal, itemId, changeId), Date.now()));
  });
  announce({ type: "reopened", proposalId });
  return undo;
}

/** Declines everything that still waits. What was applied before, or is being saved right now, stays in the record as applied. */
export async function rejectAgentProposal(proposalId: string): Promise<void> {
  const db = getDb();
  await db.transaction("rw", db.agentProposals, async () => {
    const proposal = await readProposal(proposalId);
    if (!proposal || proposal.status !== "open") return;
    const declined: ProposalDecision = { id: crypto.randomUUID(), kind: "declined", parts: partsOf(waitingRequests(proposal)), applied: [], skipped: [] };
    await db.agentProposals.put(closeProposal(withDecision(proposal, declined), Date.now()));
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
    // Pictures kept only for this Undo go when it left their note as it is, and so do those only the agent's text showed.
    await deleteUnreferencedAssets(changedNotePictureIds(entry.records));
    return { restored: undo.restored, kept: undo.kept, keptNotes: undo.keptNotes };
  });
  announce({ type: "undone", changeId });
  return result;
}

/** Proposals waiting for review, oldest first, each with the requests it still asks about. */
export async function listOpenProposals(): Promise<AgentProposal[]> {
  const open = await getDb().agentProposals.where("status").equals("open").toArray();
  return open.sort((left, right) => left.createdAt - right.createdAt).map(currentShape).map((proposal) => ({ ...proposal, requests: waitingRequests(proposal) }));
}

/** Every change applied from one suggestion, oldest first: items applied one at a time, then the rest at once. */
export async function listProposalChanges(proposalId: string): Promise<AgentChangeEntry[]> {
  const entries = await getDb().agentChanges.filter((entry) => entry.proposalId === proposalId).toArray();
  return entries.sort((left, right) => left.createdAt - right.createdAt);
}

export async function getAgentProposal(proposalId: string): Promise<AgentProposal | undefined> {
  return readProposal(proposalId);
}

export async function listAgentChanges(limit = 30): Promise<AgentChangeEntry[]> {
  return getDb().agentChanges.orderBy("createdAt").reverse().limit(limit).toArray();
}

/** What an agent should know about its own changes: what waits for review, what was decided, and what it can undo. */
export async function agentChangeStatus(pairingId: string) {
  const db = getDb();
  const [proposals, changes] = await Promise.all([
    db.agentProposals.where("pairingId").equals(pairingId).toArray().then((rows) => rows.map(currentShape)),
    db.agentChanges.where("pairingId").equals(pairingId).toArray(),
  ]);
  const open = proposals.find((proposal) => proposal.status === "open");
  const decided = proposals.filter((proposal) => proposal.status !== "open").sort((left, right) => (right.decidedAt ?? 0) - (left.decidedAt ?? 0)).slice(0, 3);
  const recent = changes.sort((left, right) => right.createdAt - left.createdAt).slice(0, 10);
  return { open: open && { ...open, requests: waitingRequests(open) }, decided, recent };
}
