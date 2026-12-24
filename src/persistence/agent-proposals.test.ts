// How a proposal keeps track of what was decided: across later suggestions, failed and slow saves, declines, and Undo.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Blob as NodeBlob } from "node:buffer";
import { shownItem } from "@/domain/agent-review";
import {
  agentChangeStatus, applyAgentItemDecision, applyAgentProposal, getAgentProposal, listOpenProposals, previewAgentProposal, rejectAgentProposal, reopenAgentItem,
  submitAgentChange, submitAgentFiles,
} from "./agent-changes";
import { registerVideoPosterMaker } from "./agent-files";
import type { AgentPairing } from "./agent-pairings";
import { runAgentWriteTool } from "./agent-writes";
import { createCollection, listCollections, renameCollection } from "./collections";
import { deleteKeepallDatabase, getDb } from "./db";
import { assignCollectionToItem, assignTagToItem, createLink, createNote, getItem, restoreItem, updateNote } from "./items";
import { createTag, listTags } from "./tags";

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
    // The review lists the oldest suggestion first, so these two can't share a millisecond.
    const clock = vi.spyOn(Date, "now").mockReturnValue(1_000);
    await submitAgentChange(agent, "r1", "tag_items", { item_id: note.id, tags: "one" });
    clock.mockReturnValue(2_000);
    await submitAgentChange(claude, "c1", "tag_items", { item_id: note.id, tags: "two" });
    clock.mockRestore();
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

  test("a saved link decided on its own stays decided, though the request that touched it names another ID", async () => {
    const link = await createLink({ url: "https://studio.example/", title: "Studio", noteContent: "Mine" });
    const other = await createNote({ content: "O" });
    await submitAgentChange(agent, "l1", "save_link", { url: "https://studio.example/", note: "Agent", tags: "unwanted" });
    await submitAgentChange(agent, "r1", "tag_items", { item_id: other.id, tags: "one" });
    const { result, decidedAt, decisions, unsaved, ...row } = (await getDb().agentProposals.toArray())[0];
    expect([result, decidedAt, decisions, unsaved]).toEqual([undefined, undefined, undefined, undefined]);
    await getDb().agentProposals.put({ ...row, decidedItems: [link.id] } as never);
    expect(await effects(row.id)).toEqual([`${other.id}#tag:add:one`]);

    // A later one about the same link is new.
    await submitAgentChange(agent, "l2", "save_link", { url: "https://studio.example/", tags: ["unwanted", "later"] });
    expect(await effects(row.id)).toEqual([`${other.id}#tag:add:one`, `${link.id}#tag:add:unwanted`, `${link.id}#tag:add:later`]);
    await applyAgentProposal(row.id, [`${link.id}#tag:add:unwanted`]);
    expect(await getItem(link.id)).toMatchObject({ noteContent: "Mine" });
    expect(await tagNames(link.id)).toEqual(["later"]);
    expect(await listOpenProposals()).toEqual([]);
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

describe("a declined suggestion stays declined", () => {
  /** Tags "one" applied on its own, then a later tag declined with the rest. */
  async function declinedLater() {
    const [note, other] = [await createNote({ title: "N", content: "N" }), await createNote({ title: "O", content: "O" })];
    await submitAgentChange(agent, "r1", "tag_items", { item_ids: [note.id, other.id], tags: "one" });
    const [{ id }] = await listOpenProposals();
    const applied = await applyAgentItemDecision(id, note.id, { ...keep, tags: ["one"] });
    return { id, note: note.id, other: other.id, applied };
  }

  test.each([["leaving the earlier tag out", []], ["keeping it", ["one"]]])("after another decision about the same item is undone and made again, %s", async (_how, tags) => {
    const { id, note, applied } = await declinedLater();
    await submitAgentChange(agent, "r2", "tag_items", { item_id: note, tags: "unwanted" });
    await rejectAgentProposal(id);
    await reopenAgentItem(id, note, applied.changeId);
    expect(await effects(id)).toEqual([`${note}#tag:add:one`]);
    await applyAgentItemDecision(id, note, { ...keep, tags });
    expect(await listOpenProposals()).toEqual([]);
    expect(await tagNames(note)).toEqual(tags);
    const [last] = (await reviewed()).recently_reviewed;
    expect(last.skipped).toContainEqual({ text: 'Tags on "N": add "unwanted"', reason: "Declined" });
  });

  test("after a different item is undone and something new is decided about it", async () => {
    const { id, note, other, applied } = await declinedLater();
    await rejectAgentProposal(id);
    await reopenAgentItem(id, note, applied.changeId);
    await submitAgentChange(agent, "r2", "tag_items", { item_id: other, tags: "two" });
    await applyAgentItemDecision(id, other, keep);
    expect(await effects(id)).toEqual([`${note}#tag:add:one`]);
    await applyAgentProposal(id);
    expect(await tagNames(other)).toEqual([]);
  });
});

describe("the reviewer applies only what they saw", () => {
  async function suggested() {
    const work = await createCollection({ name: "Work" });
    const mine = await createTag({ name: "mine" });
    const note = await createNote({ title: "N", content: "Body" });
    await assignCollectionToItem(note.id, work.id);
    await assignTagToItem(note.id, mine.id);
    await submitAgentChange(agent, "r1", "add_note", { item_id: note.id, text: "Agent" });
    const [{ id }] = await listOpenProposals();
    const preview = (await previewAgentProposal(id))!;
    const names = { collections: new Map(Object.entries(preview.names.collections)), tags: new Map(Object.entries(preview.names.tags)) };
    return { id, note: note.id, work, mine, shown: { requests: preview.steps.map((step) => step.id), item: shownItem(preview.items[note.id], names) } };
  }
  const decision = { collection: "Work", tags: ["mine"], note: "Body\n\nAgent", trash: false };

  test.each<[string, (ids: { note: string; work: string }) => Promise<unknown>]>([
    ["note", ({ note }) => updateNote(note, { content: "Edited by me" })],
    ["collection", async ({ note }) => assignCollectionToItem(note, (await createCollection({ name: "Other" })).id)],
    ["tags", async ({ note }) => assignTagToItem(note, (await createTag({ name: "new" })).id)],
    ["collection's name", ({ work }) => renameCollection(work, "Renamed")],
  ])("an item whose %s changed since is left alone, and stays up for review", async (_what, edit) => {
    const { id, note, work, shown } = await suggested();
    await edit({ note, work: work.id });
    const before = await getDb().items.toArray();
    await expect(applyAgentItemDecision(id, note, decision, shown)).rejects.toMatchObject({ code: "item-changed" });
    expect(await getDb().items.toArray()).toEqual(before);
    expect(await getDb().agentChanges.count()).toBe(0);
    expect(await openRequests()).toEqual([["r1"]]);
    expect(await effects(id)).toEqual([`${note}#note:r1`]);
  });

  test("an unchanged item applies, and a suggestion about it that arrived unseen is asked about next", async () => {
    const { id, note, shown } = await suggested();
    await submitAgentChange(agent, "r2", "move_to_trash", { item_id: note });
    expect((await applyAgentItemDecision(id, note, decision, shown)).remaining).toBe(1);
    expect(await getItem(note)).toMatchObject({ content: "Body\n\nAgent" });
    expect(await effects(id)).toEqual([`${note}#trash`]);
  });

  test("Apply all leaves a suggestion that arrived after the click up for review", async () => {
    const { id, note, shown } = await suggested();
    await submitAgentChange(agent, "r2", "move_to_trash", { item_id: note });
    await applyAgentProposal(id, [], shown.requests);
    expect(await getItem(note)).toMatchObject({ content: "Body\n\nAgent" });
    expect(await openRequests()).toEqual([["r2"]]);
    expect(await effects(id)).toEqual([`${note}#trash`]);
  });

  test.each([["in Trash", false], ["taken out of Trash", true]])("a saved note the user edited and then undid isn't written over by saving it again, %s", async (_where, restored) => {
    const result = await submitAgentChange(agent, "r1", "save_note", { text: "Agent idea" });
    const note = (result as { itemId: string }).itemId;
    const [{ id }] = await listOpenProposals();
    const saved = await applyAgentItemDecision(id, note, keep);
    await updateNote(note, { content: "Edited by me" });
    await reopenAgentItem(id, note, saved.changeId);
    if (restored) await restoreItem(note);
    expect((await previewAgentProposal(id))!.items[note]).toMatchObject({ content: "Edited by me" });
    await applyAgentProposal(id);
    expect(await getItem(note)).toMatchObject({ content: "Edited by me" });
    expect(await listOpenProposals()).toEqual([]);
  });

  test("a decision made in another tab isn't made twice", async () => {
    const { id, note, shown } = await suggested();
    await submitAgentChange(agent, "r2", "save_note", { text: "Other" });
    await applyAgentItemDecision(id, note, { ...decision, note: null }, shown);
    await expect(applyAgentItemDecision(id, note, decision, shown)).rejects.toMatchObject({ code: "already-reviewed" });
  });
});

describe("two tabs saving the same file", () => {
  test.each([["first", 0], ["second", 1]])("Undo in the %s offers it again, and nothing is left open empty", async (_which, tab) => {
    const [fileId] = await sendFiles("files", ["a.txt"]);
    const [{ id }] = await listOpenProposals();
    // The second tab decides while the first one saves, and gets to the file once it's there.
    let second: ReturnType<typeof applyAgentItemDecision> | undefined;
    const get = getDb().items.get.bind(getDb().items);
    const spy = vi.spyOn(getDb().items, "get").mockImplementationOnce(((key: string) => {
      // The first tab looked; now the second one decides and waits for the first.
      spy.mockImplementationOnce((async (other: string) => { await first; return get(other); }) as never);
      second = applyAgentItemDecision(id, fileId, keep);
      return new Promise((resolve) => { setTimeout(() => resolve(get(key)), 50); });
    }) as never);
    const first: ReturnType<typeof applyAgentItemDecision> = applyAgentItemDecision(id, fileId, keep);
    const results = [await first, await second!];
    expect(await getItem(fileId)).not.toBeNull();
    expect(await listOpenProposals()).toEqual([]);
    const [{ applied }] = (await reviewed()).recently_reviewed;

    await reopenAgentItem(id, fileId, results[tab].changeId);
    expect(await getItem(fileId)).toBeNull();
    expect(await openRequests()).toEqual([["files"]]);
    expect(await effects(id)).toEqual([`create:files:${fileId}`]);
    // The other tab's Undo has nothing left to take back.
    await reopenAgentItem(id, fileId, results[1 - tab].changeId);
    expect(await openRequests()).toEqual([["files"]]);
    expect(applied).toEqual(['Save "a.txt"']);
  });
});

describe("answers to the agent", () => {
  test("a new item the reviewer doesn't save reads as declined", async () => {
    const [fileId] = await sendFiles("files", ["a.txt"]);
    const [{ id }] = await listOpenProposals();
    await applyAgentItemDecision(id, fileId, { ...keep, trash: true });
    const status = await reviewed();
    expect(status.recently_reviewed).toMatchObject([{ decision: "declined", applied: [], skipped: [{ text: 'Save "a.txt"', reason: "Declined" }] }]);
    expect(status.what_to_do_next).toContain("declined");
    await reopenAgentItem(id, fileId);
    expect(await openRequests()).toEqual([["files"]]);
  });

  test("a retry of a reviewed request doesn't say it still waits", async () => {
    const note = await createNote({ content: "N" });
    await submitAgentChange(agent, "r1", "tag_items", { item_id: note.id, tags: "one" });
    await sendFiles("files", ["a.txt"]);
    const [{ id }] = await listOpenProposals();
    await applyAgentItemDecision(id, note.id, { ...keep, tags: ["one"] });
    expect(await submitAgentChange(agent, "r1", "tag_items", { item_id: note.id, tags: "one" })).toMatchObject({ status: "nothing_to_do", notes: [expect.stringContaining("already reviewed")] });
    expect(await submitAgentFiles(agent, "files", { files: [file("a.txt")] })).toMatchObject({ status: "waiting_for_review", pending: 1 });
  });
});
