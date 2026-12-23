// How a proposal keeps track of what was decided: across later suggestions, failed and slow saves, declines, and Undo.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Blob as NodeBlob } from "node:buffer";
import {
  agentChangeStatus, applyAgentItemDecision, applyAgentProposal, getAgentProposal, listOpenProposals, previewAgentProposal, rejectAgentProposal, reopenAgentItem,
  submitAgentChange, submitAgentFiles,
} from "./agent-changes";
import { registerVideoPosterMaker } from "./agent-files";
import type { AgentPairing } from "./agent-pairings";
import { runAgentWriteTool } from "./agent-writes";
import { createCollection, listCollections } from "./collections";
import { deleteKeepallDatabase, getDb } from "./db";
import { createNote, getItem } from "./items";
import { listTags } from "./tags";

const pairing = (id: string, access: AgentPairing["access"] = "suggest"): AgentPairing => ({ id, relayUrl: "http://localhost:8787", agentName: id, pairKey: new Uint8Array(32), createdAt: 1, access });
const agent = pairing("codex");
const file = (name: string) => ({ name, type: name.endsWith(".mp4") ? "video/mp4" : "text/plain", data: btoa(`Bytes of ${name}`) });
const keep = { collection: null as string | null, tags: [] as string[], note: null, trash: false };

async function sendFiles(requestId: string, names: string[], from = agent) {
  const result = await submitAgentFiles(from, requestId, { files: names.map(file) });
  return (result as { itemIds: string[] }).itemIds;
}
const openRequests = async () => (await listOpenProposals()).map((proposal) => proposal.requests.map((entry) => entry.id));
const effects = async (proposalId: string) => (await previewAgentProposal(proposalId))!.steps.flatMap((step) => step.effects.map((effect) => effect.key));
const tagNames = async (id: string) => {
  const names = new Map((await listTags()).map((tag) => [tag.id, tag.name]));
  return (await getItem(id))!.tagIds.map((tag) => names.get(tag)).sort();
};
const failNextSave = () => vi.spyOn(getDb().documentAssets, "add").mockRejectedValueOnce(new Error("Storage is full."));
const reviewed = async (from = agent) => ((await runAgentWriteTool("check_changes", {}, { appOrigin: "http://localhost", pairingId: from.id, requestId: "check" })) as {
  waiting_for_review: { suggestions: string[] } | null; what_to_do_next: string;
  recently_reviewed: Array<{ decision: string; applied: string[]; skipped: Array<{ text: string; reason: string }> }>;
});

/** Holds video saves until `finish`, so something else can happen meanwhile. */
function slowSave() {
  let finish!: () => void;
  let started!: () => void;
  const saving = new Promise<void>((resolve) => { started = resolve; });
  const gate = new Promise<void>((resolve) => { finish = resolve; });
  registerVideoPosterMaker(async () => {
    started();
    await gate;
    throw new Error("No poster");
  });
  return { saving, finish };
}

beforeEach(async () => {
  await deleteKeepallDatabase();
  await getDb().agentPairings.bulkPut([agent, pairing("claude")]);
  registerVideoPosterMaker(async () => { throw new Error("No poster"); });
  vi.stubGlobal("File", class extends NodeBlob {
    constructor(parts: BlobPart[], readonly name: string, options?: FilePropertyBag) {
      super(parts as never, options as never);
    }
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("suggestions that arrive after a decision", () => {
  test("a later suggestion for an item Apply all settled is asked about, not dropped", async () => {
    const note = await createNote({ content: "N" });
    await submitAgentChange(agent, "r1", "tag_items", { item_id: note.id, tags: "one" });
    const [fileId] = await sendFiles("files", ["a.txt"]);
    const [{ id }] = await listOpenProposals();
    failNextSave();
    await applyAgentProposal(id);
    // The same tag again counts as a new suggestion too, once the user took it off.
    await submitAgentChange(agent, "r2", "tag_items", { item_id: note.id, tags: "two" });
    expect(await openRequests()).toEqual([["files", "r2"]]);
    expect(await effects(id)).toEqual([`create:files:${fileId}`, `${note.id}#tag:add:two`]);

    // Saving the file on its own leaves the new suggestion up for review.
    expect((await applyAgentItemDecision(id, fileId, keep)).remaining).toBe(1);
    expect(await openRequests()).toEqual([["r2"]]);
    await applyAgentProposal(id);
    expect(await tagNames(note.id)).toEqual(["one", "two"]);
    expect((await getAgentProposal(id))!.result!.skipped).toEqual([]);
  });

  test("a later suggestion for an item decided on its own is asked about, even when it repeats a declined one", async () => {
    const [note, other] = [await createNote({ content: "N" }), await createNote({ content: "O" })];
    await submitAgentChange(agent, "r1", "tag_items", { item_ids: [note.id, other.id], tags: "one" });
    const [{ id }] = await listOpenProposals();
    await applyAgentItemDecision(id, note.id, keep);
    const again = await submitAgentChange(agent, "r2", "tag_items", { item_id: note.id, tags: "one" });
    expect(again).toMatchObject({ status: "waiting_for_review", pending: 2 });
    expect((await effects(id)).sort()).toEqual([`${note.id}#tag:add:one`, `${other.id}#tag:add:one`].sort());
    expect((await applyAgentItemDecision(id, other.id, keep)).remaining).toBe(1);
    await applyAgentProposal(id);
    expect(await tagNames(note.id)).toEqual(["one"]);
    expect(await tagNames(other.id)).toEqual([]);
  });

  test("one that arrives during a slow save stays, for the item just decided too", async () => {
    const note = await createNote({ content: "N" });
    await submitAgentChange(agent, "r1", "tag_items", { item_id: note.id, tags: "one" });
    const [video] = await sendFiles("files", ["a.mp4"]);
    const [{ id }] = await listOpenProposals();
    const { saving, finish } = slowSave();
    const applying = applyAgentProposal(id);
    await saving;
    expect(await submitAgentChange(agent, "r2", "tag_items", { item_id: note.id, tags: "two" })).toMatchObject({ status: "waiting_for_review", pending: 2 });
    finish();
    expect((await applying).skipped).toEqual([]);
    expect(await getItem(video)).not.toBeNull();
    expect(await openRequests()).toEqual([["r2"]]);
    expect(await effects(id)).toEqual([`${note.id}#tag:add:two`]);
  });

  test("a change agent's small edit applies at once when only a file waits for a retry, or is being saved", async () => {
    const change = pairing("codex", "change");
    const note = await createNote({ content: "N" });
    await sendFiles("files", ["a.txt"]);
    const [{ id }] = await listOpenProposals();
    // Not decided yet: later edits join the review, so they stay in order.
    expect(await submitAgentChange(change, "r1", "tag_items", { item_id: note.id, tags: "one" })).toMatchObject({ status: "waiting_for_review", pending: 2 });
    failNextSave();
    await applyAgentProposal(id);
    expect(await submitAgentChange(change, "r2", "tag_items", { item_id: note.id, tags: "two" })).toMatchObject({ status: "applied" });
    expect(await tagNames(note.id)).toEqual(["one", "two"]);
    expect(await submitAgentFiles(change, "more", { files: [file("b.txt")] })).toMatchObject({ status: "applied" });
    expect(await openRequests()).toEqual([["files"]]);
  });
});

describe("declining while files are being saved", () => {
  test.each([["Apply all", true], ["one item's save", false]])("%s still saves its file, and the record says so", async (_how, all) => {
    const [video, second] = await sendFiles("files", ["a.mp4", "b.mp4"]);
    const [{ id }] = await listOpenProposals();
    const { saving, finish } = slowSave();
    const applying = all ? applyAgentProposal(id) : applyAgentItemDecision(id, video, keep);
    await saving;
    await rejectAgentProposal(id);
    expect(await getDb().agentFiles.count()).toBe(2);
    finish();
    await applying;
    expect(await getItem(video)).not.toBeNull();
    expect(!!(await getItem(second))).toBe(all);
    expect(await listOpenProposals()).toEqual([]);
    const [last] = (await reviewed()).recently_reviewed;
    expect(last).toMatchObject({ decision: "applied", applied: [all ? "Save 2 files" : 'Save "a.mp4"'], skipped: all ? [] : [{ text: "Save b.mp4", reason: "Declined" }] });
    expect(await getDb().agentFiles.count()).toBe(0);
  });

  test("another tab's decline leaves the bytes while this one saves", async () => {
    let shared = 0;
    vi.stubGlobal("navigator", { locks: { request: async (_name: string, options: { mode?: string; ifAvailable?: boolean }, action: (lock: object | null) => unknown) => {
      if (options.ifAvailable) return action(shared ? null : {});
      shared += 1;
      try { return await action({}); } finally { shared -= 1; }
    } } });
    const [video] = await sendFiles("files", ["a.mp4"]);
    const [{ id }] = await listOpenProposals();
    const { saving, finish } = slowSave();
    const applying = applyAgentProposal(id);
    await saving;
    // What this tab tells the others.
    expect(shared).toBe(1);
    finish();
    await applying;
    expect(shared).toBe(0);
    expect(await getItem(video)).not.toBeNull();
    expect(await getDb().agentFiles.count()).toBe(0);
  });

  test("a file that fails after the decline is recorded as declined, once", async () => {
    await sendFiles("files", ["a.mp4"]);
    const [{ id }] = await listOpenProposals();
    const { saving, finish } = slowSave();
    const applying = applyAgentProposal(id);
    await saving;
    await rejectAgentProposal(id);
    vi.spyOn(getDb().videoAssets, "add").mockRejectedValueOnce(new Error("Storage is full."));
    finish();
    await applying;
    expect((await reviewed()).recently_reviewed).toMatchObject([{ decision: "declined", applied: [], skipped: [{ reason: "Declined" }] }]);
    expect(await listOpenProposals()).toEqual([]);
    expect(await getDb().agentFiles.count()).toBe(0);
  });
});

describe("Undo puts back only what that decision settled", () => {
  test("a change the user unticked stays left out", async () => {
    const note = await createNote({ content: "N" });
    await createCollection({ name: "Misc" });
    await submitAgentChange(agent, "rename", "rename_collection", { collection: "Misc", new_name: "Inbox" });
    await submitAgentChange(agent, "tag", "tag_items", { item_id: note.id, tags: "unwanted" });
    const [fileId] = await sendFiles("files", ["a.txt"]);
    const [{ id }] = await listOpenProposals();
    failNextSave();
    await applyAgentProposal(id, ["rename:misc", `${note.id}#tag:add:unwanted`]);
    const saved = await applyAgentItemDecision(id, fileId, keep);
    await reopenAgentItem(id, fileId, saved.changeId);
    expect(await openRequests()).toEqual([["files"]]);
    await applyAgentProposal(id);
    expect((await listCollections()).map((row) => row.name)).toEqual(["Misc"]);
    expect(await tagNames(note.id)).toEqual([]);
    expect(await getItem(fileId)).not.toBeNull();
  });

  test("an item undone after the rest was declined comes back alone, and its result goes", async () => {
    const [note, other] = [await createNote({ title: "N", content: "N" }), await createNote({ title: "O", content: "O" })];
    await submitAgentChange(agent, "r1", "tag_items", { item_ids: [note.id, other.id], tags: "one" });
    const [{ id }] = await listOpenProposals();
    const first = await applyAgentItemDecision(id, note.id, { ...keep, tags: ["one"] });
    await rejectAgentProposal(id);
    expect((await reviewed()).recently_reviewed).toMatchObject([{ decision: "applied", applied: ['Tags on "N": add "one"'], skipped: [{ reason: "Declined" }] }]);
    await reopenAgentItem(id, note.id, first.changeId);
    expect(await effects(id)).toEqual([`${note.id}#tag:add:one`]);
    await rejectAgentProposal(id);
    expect((await reviewed()).recently_reviewed).toMatchObject([{ decision: "declined", applied: [] }]);
  });
});

describe("what the agent hears", () => {
  async function partly() {
    const note = await createNote({ title: "N", content: "N" });
    await submitAgentChange(agent, "r1", "tag_items", { item_id: note.id, tags: "one" });
    const ids = await sendFiles("files", ["a.txt", "b.txt"]);
    const [{ id }] = await listOpenProposals();
    failNextSave();
    const outcome = await applyAgentProposal(id);
    expect(outcome).toMatchObject({ applied: ['Tags on "N": add "one"', "Save b.txt"], skipped: [{ text: "Save a.txt", reason: "Storage is full." }] });
    return { id, ids };
  }

  test("what was applied, after the file left over is declined", async () => {
    const { id } = await partly();
    expect((await reviewed()).waiting_for_review?.suggestions).toHaveLength(1);
    await rejectAgentProposal(id);
    const status = await reviewed();
    expect(status.recently_reviewed).toMatchObject([{ decision: "applied", applied: ['Tags on "N": add "one"', "Save b.txt"], skipped: [{ text: "Save a.txt", reason: "Declined" }] }]);
    expect(status.what_to_do_next).toContain("what was applied and what was skipped");
  });

  test.each([["Apply all", true], ["on its own", false]])("everything, once the file left over is saved %s", async (_how, all) => {
    const { id, ids } = await partly();
    if (all) await applyAgentProposal(id);
    else await applyAgentItemDecision(id, ids[0], keep);
    expect((await reviewed()).recently_reviewed).toMatchObject([{ decision: "applied", applied: ['Tags on "N": add "one"', "Save b.txt", 'Save "a.txt"'], skipped: [] }]);
    // Both changes can be undone from what the agent hears.
    const status = await reviewed();
    expect(status.recently_reviewed[0]).toMatchObject({ change_ids: (await getDb().agentChanges.orderBy("createdAt").toArray()).map((entry) => entry.id) });
  });
});

describe("two agents at once", () => {
  test("each proposal keeps its own decisions, for the same item too", async () => {
    const note = await createNote({ content: "N" });
    const claude = pairing("claude");
    await submitAgentChange(agent, "r1", "tag_items", { item_id: note.id, tags: "one" });
    await submitAgentChange(claude, "c1", "tag_items", { item_id: note.id, tags: "two" });
    const [failed] = await sendFiles("files", ["a.txt"]);
    const [other] = await sendFiles("claude-files", ["b.txt"], claude);
    const [first, second] = await listOpenProposals();
    failNextSave();
    await applyAgentProposal(first.id);
    expect(await effects(second.id)).toHaveLength(1);
    expect(await getDb().agentFiles.count()).toBe(2);
    await rejectAgentProposal(second.id);
    expect(await getItem(other)).toBeNull();
    expect(await openRequests()).toEqual([["files"]]);
    await applyAgentProposal(first.id);
    expect(await getItem(failed)).not.toBeNull();
    expect((await agentChangeStatus(claude.id)).decided).toMatchObject([{ status: "rejected" }]);
  });
});

describe("proposals stored by earlier versions", () => {
  /** An open proposal for one tag on two notes and a file, rewritten to an earlier shape. */
  async function stored(shape: (ids: { note: string; fileId: string }) => object) {
    const [note, other] = [await createNote({ content: "N" }), await createNote({ content: "O" })];
    await submitAgentChange(agent, "r1", "tag_items", { item_ids: [note.id, other.id], tags: "one" });
    const [fileId] = await sendFiles("files", ["a.txt"]);
    const [{ id }] = await listOpenProposals();
    const row = (await getDb().agentProposals.get(id))!;
    await getDb().agentProposals.put({ id, pairingId: row.pairingId, agentName: row.agentName, status: "open", requests: row.requests, createdAt: 1, updatedAt: 1, ...shape({ note: note.id, fileId }) } as never);
    return { id, note: note.id, other: other.id, fileId };
  }

  test("items decided on their own stay decided, can be undone, and don't hide later suggestions", async () => {
    const { id, note, other, fileId } = await stored((ids) => ({ decidedItems: [ids.note] }));
    expect(await effects(id)).toEqual([`${other}#tag:add:one`, `create:files:${fileId}`]);
    await submitAgentChange(agent, "r2", "tag_items", { item_id: note, tags: "two" });
    expect(await effects(id)).toContain(`${note}#tag:add:two`);
    expect(await effects(id)).not.toContain(`${note}#tag:add:one`);
    await reopenAgentItem(id, note);
    expect(await effects(id)).toContain(`${note}#tag:add:one`);
    await applyAgentProposal(id);
    expect(await tagNames(note)).toEqual(["one", "two"]);
  });

  test("one left open for a failed file keeps what was settled", async () => {
    const { id, note, fileId } = await stored((ids) => ({ decidedItems: [ids.note], settledRequests: ["r1"] }));
    expect(await openRequests()).toEqual([["files"]]);
    await submitAgentChange(agent, "r2", "tag_items", { item_id: note, tags: "two" });
    await applyAgentItemDecision(id, fileId, keep);
    expect(await openRequests()).toEqual([["r2"]]);
    expect(await effects(id)).toEqual([`${note}#tag:add:two`]);
  });
});
