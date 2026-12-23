// What was decided about an agent's suggestions, kept as a log on the proposal. Each decision names the requests, and
// the items in them, that it settled, so one the agent adds later is never settled by an earlier decision. What still
// waits, and what the agent hears at the end, both follow from the log. Pure: agent-changes.ts reads and writes rows.
import { fileFailureText, issueText, stepText, type ChangeRequest, type FileSaveFailure, type SeenItems, type StepIssue, type StepSummary } from "@/domain/agent-changes";
import { fileGroups } from "@/domain/agent-files";

export type AgentProposalRequest = {
  id: string; tool: string; request: ChangeRequest;
  /** The step in US English, for agents. `summary` is the same as data, which people read; older requests lack it. */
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
export type BackupOutcome = { status: "saved" | "off" } | { status: "failed"; message: string };
/** `changeIds` lists every change when a proposal was applied in more than one. */
export type AgentProposalResult = { applied: string[]; skipped: SkippedStep[]; changeId?: string; changeIds?: string[]; backup: BackupOutcome; effects?: number };

/** What a decision settled in one request: these items or, without `items`, everything it asks. */
export type DecidedPart = { requestId: string; items?: string[] };

/** One decision: about one item, everything that waited ("all"), or declining everything that waited. */
export type ProposalDecision = {
  id: string;
  kind: "item" | "all" | "declined";
  /** The item an "item" decision is about. */
  itemId?: string;
  parts: DecidedPart[];
  /** What it did and didn't do, in US English for agents. Declined suggestions are listed from `parts`. */
  applied: string[];
  skipped: SkippedStep[];
  changeId?: string;
  backup?: BackupOutcome;
  effects?: number;
};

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
  /** Every decision so far, oldest first. */
  decisions?: ProposalDecision[];
  /** Items the reviewer approved whose files are being saved, or couldn't be and wait for a retry. */
  unsaved?: string[];
};

/** How earlier versions kept decisions. Read through `currentShape`; never written. */
type StoredProposal = AgentProposal & { decidedItems?: string[]; settledRequests?: string[] };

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

export function skippedStep(summary: StepSummary, why: SkipReason): SkippedStep {
  return { text: stepText(summary), reason: skipReasonText(why), summary, why };
}

/** The items a request names, including ones it would create. */
export function requestItems(request: ChangeRequest): string[] {
  if ("itemIds" in request) return request.itemIds;
  return "itemId" in request && request.itemId ? [request.itemId] : [];
}

/** A request about only some of the items it names. */
export function requestFor(request: ChangeRequest, items: readonly string[]): ChangeRequest {
  if (!("itemIds" in request)) return request;
  const itemIds = request.itemIds.filter((id) => items.includes(id));
  if (request.kind !== "save_file") return { ...request, itemIds };
  return { ...request, itemIds, files: fileGroups(request.files, request.gallery).filter((_, index) => items.includes(request.itemIds[index])).flat() };
}

function entryFor(entry: AgentProposalRequest, items: readonly string[]): AgentProposalRequest {
  if (requestItems(entry.request).every((id) => items.includes(id))) return entry;
  const request = requestFor(entry.request, items);
  if (request.kind !== "save_file") return { ...entry, request };
  const summary: StepSummary = { kind: "saveNamed", names: request.files.map((file) => file.name).join(", ") };
  return { ...entry, request, summary, text: stepText(summary) };
}

/** The requests nobody decided yet, each with only the items still to decide. */
export function waitingRequests(proposal: AgentProposal): AgentProposalRequest[] {
  const parts = (proposal.decisions ?? []).flatMap((decision) => decision.parts);
  return proposal.requests.flatMap((entry) => {
    const settled = parts.filter((part) => part.requestId === entry.id);
    if (settled.some((part) => !part.items)) return [];
    const items = requestItems(entry.request);
    const left = items.filter((id) => !settled.some((part) => part.items?.includes(id)));
    return left.length || !items.length ? [entryFor(entry, left)] : [];
  });
}

/** Everything in these requests, for a decision that settles it all. `except` stays undecided. */
export function partsOf(entries: readonly AgentProposalRequest[], except: readonly string[] = []): DecidedPart[] {
  return entries.flatMap((entry): DecidedPart[] => {
    const items = requestItems(entry.request);
    if (!items.length) return [{ requestId: entry.id }];
    const settled = items.filter((id) => !except.includes(id));
    return settled.length ? [{ requestId: entry.id, items: settled }] : [];
  });
}

function settledItems(decisions: readonly ProposalDecision[]): Set<string> {
  return new Set(decisions.flatMap((decision) => decision.parts.flatMap((part) => part.items ?? [])));
}

/** Items another decision than `decisionId` settled, other than by declining them. */
export function acceptedElsewhere(proposal: AgentProposal, decisionId: string): Set<string> {
  return settledItems((proposal.decisions ?? []).filter((decision) => decision.id !== decisionId && decision.kind !== "declined"));
}

/**
 * Adds a decision, or replaces the one with its ID. Files in `saved` were saved after all, so they no longer count as
 * declined when the reviewer declined them meanwhile.
 */
export function withDecision(proposal: AgentProposal, decision: ProposalDecision, saved: readonly string[] = []): AgentProposal {
  const earlier = (proposal.decisions ?? []).map((entry) => (entry.kind === "declined" ? {
    ...entry,
    parts: entry.parts.flatMap((part): DecidedPart[] => {
      const items = part.items?.filter((id) => !saved.includes(id));
      return items && !items.length ? [] : [{ ...part, ...(items ? { items } : {}) }];
    }),
  } : entry));
  const decisions = earlier.some((entry) => entry.id === decision.id) ? earlier.map((entry) => (entry.id === decision.id ? decision : entry)) : [...earlier, decision];
  const settled = settledItems(decisions);
  return { ...proposal, decisions, unsaved: proposal.unsaved?.filter((id) => !settled.has(id)) };
}

/** Takes back the last decision about one item, or the one that made `changeId`, and opens the proposal again. */
export function withoutItemDecision(proposal: AgentProposal, itemId: string, changeId?: string): AgentProposal {
  const decisions = proposal.decisions ?? [];
  const about = decisions.filter((decision) => decision.kind === "item" && decision.itemId === itemId);
  const undone = about.findLast((decision) => decision.changeId === changeId) ?? about.at(-1);
  if (!undone) return proposal;
  return {
    ...proposal, status: "open", decidedAt: undefined, result: undefined,
    decisions: decisions.filter((decision) => decision !== undone), unsaved: proposal.unsaved?.filter((id) => id !== itemId),
  };
}

function declinedSteps(proposal: AgentProposal, decision: ProposalDecision): SkippedStep[] {
  return decision.parts.flatMap((part): SkippedStep[] => {
    const request = proposal.requests.find((entry) => entry.id === part.requestId);
    if (!request) return [];
    const { text, summary } = part.items ? entryFor(request, part.items) : request;
    const why: SkipReason = { kind: "declined" };
    return [{ text, reason: skipReasonText(why), ...(summary ? { summary } : {}), why }];
  });
}

/** What every decision did, together. A file that failed counts only while nothing else was decided about it. */
function proposalResult(proposal: AgentProposal): AgentProposalResult {
  const decisions = proposal.decisions ?? [];
  const settled = settledItems(decisions);
  const over = ({ why }: SkippedStep) => why?.kind === "saveFailed" && !!why.failure.itemId && settled.has(why.failure.itemId);
  const changeIds = decisions.flatMap((decision) => decision.changeId ?? []);
  return {
    applied: decisions.flatMap((decision) => decision.applied),
    skipped: decisions.flatMap((decision) => (decision.kind === "declined" ? declinedSteps(proposal, decision) : decision.skipped.filter((step) => !over(step)))),
    changeId: decisions.findLast((decision) => decision.kind === "all" && decision.changeId)?.changeId ?? changeIds.at(-1),
    ...(changeIds.length > 1 ? { changeIds } : {}),
    backup: decisions.findLast((decision) => decision.backup)?.backup ?? { status: "off" },
    effects: decisions.reduce((total, decision) => total + (decision.effects ?? 0), 0),
  };
}

/** Closes a proposal, or brings a closed one's record up to date. It's declined when nothing in it was applied. */
export function closeProposal(proposal: AgentProposal, now: number): AgentProposal {
  const result = proposalResult(proposal);
  const declined = !result.applied.length && (proposal.decisions ?? []).some((decision) => decision.kind === "declined" && decision.parts.length);
  return { ...proposal, status: declined ? "rejected" : "applied", decidedAt: proposal.decidedAt ?? now, updatedAt: now, result, unsaved: undefined };
}

/** Whether anything waits for the reviewer's decision, and not just for a file they approved to be saved. */
export function awaitsDecision(proposal: AgentProposal): boolean {
  return waitingRequests(proposal).some(({ request }) => request.kind !== "save_file" || request.itemIds.some((id) => !proposal.unsaved?.includes(id)));
}

/**
 * A stored proposal with its decisions as a log. Earlier versions listed the items and requests settled so far, which
 * can only be about the requests there now: later ones are added after this ran.
 */
export function currentShape(stored: AgentProposal): AgentProposal {
  const { decidedItems = [], settledRequests = [], ...proposal } = stored as StoredProposal;
  if (!decidedItems.length && !settledRequests.length) return proposal;
  const earlier = (id: string, kind: ProposalDecision["kind"], parts: DecidedPart[]): ProposalDecision => ({ id, kind, parts, applied: [], skipped: [] });
  const items = decidedItems.map((itemId) => ({
    ...earlier(`item:${itemId}`, "item", proposal.requests.filter((entry) => requestItems(entry.request).includes(itemId)).map((entry) => ({ requestId: entry.id, items: [itemId] }))), itemId,
  }));
  const settled = partsOf(proposal.requests.filter((entry) => settledRequests.includes(entry.id)), decidedItems);
  return { ...proposal, decisions: [...items, ...(settled.length ? [earlier("settled", "all", settled)] : []), ...(proposal.decisions ?? [])] };
}
