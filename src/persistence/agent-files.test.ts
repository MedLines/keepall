import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Blob as NodeBlob } from "node:buffer";
import { agentChangeStatus, applyAgentItemDecision, applyAgentProposal, listAgentChanges, listOpenProposals, previewAgentProposal, rejectAgentProposal, reopenAgentItem, submitAgentChange, submitAgentFiles, undoAgentChange } from "./agent-changes";
import type { AgentPairing } from "./agent-pairings";
import { cleanUpReviewedFiles, getPendingFile, holdReviewFiles, registerVideoPosterMaker, saveFileItems } from "./agent-files";
import { exportKeepallArchive, validateKeepallArchive } from "./backup-archive";
import { createCollection, deleteCollection, listCollections } from "./collections";
import { deleteKeepallDatabase, getDb } from "./db";
import { createNote, getItem, permanentlyDeleteItem } from "./items";
import { listTags } from "./tags";

const pairing = (access: AgentPairing["access"]): AgentPairing => ({ id: `pairing-${access}`, relayUrl: "http://localhost:8787", agentName: "Claude Code", pairKey: new Uint8Array(32), createdAt: 1, access });
const base64 = (text: string) => Buffer.from(text).toString("base64");
const markdown = { name: "job-search.md", type: "text/markdown", data: base64("# Job search\n\n- [ ] Send the form\n- ==Video interview== on Monday\n") };
const text = { name: "notes.txt", type: "text/plain", data: base64("Plain notes") };

describe("agent files", () => {
  beforeEach(async () => {
    await deleteKeepallDatabase();
  });

  test("a suggesting agent's files wait in this browser, show in the review, and save as documents when applied", async () => {
    const result = await submitAgentFiles(pairing("suggest"), "f1", { files: [markdown, text], collection: "Job search", tags: ["todo"], note: "From the **agent**" });
    expect(result).toMatchObject({ status: "waiting_for_review", step: 'Save 2 files to "Job search" (new collection), tagged "todo"' });
    const itemIds = (result as { itemIds: string[] }).itemIds;
    expect(itemIds).toHaveLength(2);
    expect(await getItem(itemIds[0])).toBeFalsy();
    expect(await listCollections()).toEqual([]);

    const [proposal] = await listOpenProposals();
    const preview = (await previewAgentProposal(proposal.id))!;
    expect(preview.items[itemIds[0]]).toMatchObject({ type: "document", format: "markdown", title: "job-search", noteFormat: "markdown" });
    const fileId = (preview.items[itemIds[0]] as { assetId: string }).assetId.slice("pending:".length);
    expect((await getPendingFile(fileId))?.name).toBe("job-search.md");

    const applied = await applyAgentProposal(proposal.id);
    expect(applied.changeId).toBeDefined();
    const saved = await getItem(itemIds[0]);
    expect(saved).toMatchObject({ type: "document", format: "markdown", sourceFileName: "job-search.md", noteContent: "From the **agent**", noteFormat: "markdown" });
    expect(saved?.collectionIds).toHaveLength(1);
    expect(await getItem(itemIds[1])).toMatchObject({ type: "document", format: "text" });
    expect(await getPendingFile(fileId)).toBeUndefined();

    // Undo puts the saved files in Trash. Their new collection stays, since items in Trash still belong to it.
    const undone = await undoAgentChange(applied.changeId!);
    expect(undone.restored).toBe(2);
    expect((await getDb().items.get(itemIds[0]))?.deletedAt).toBeDefined();
    expect(undone.kept).toContain('Kept the new collection "Job search" because items are in it');
  });

  test("a changing agent's small batch saves at once, and a retry doesn't save twice", async () => {
    const first = await submitAgentFiles(pairing("change"), "f2", { files: [markdown] });
    expect(first).toMatchObject({ status: "applied" });
    const [id] = (first as { itemIds: string[] }).itemIds;
    expect(await getItem(id)).toMatchObject({ type: "document", title: "job-search" });
    const retry = await submitAgentFiles(pairing("change"), "f2", { files: [markdown] });
    expect(retry).toMatchObject({ status: "applied", changeId: (first as { changeId: string }).changeId });
    expect(await getDb().items.count()).toBe(1);
    expect((await listAgentChanges())[0].records.some((record) => record.id === id && record.before === null)).toBe(true);
  });

  test("declining forgets the files, and one file can be saved on its own with the reviewer's organization", async () => {
    const declined = await submitAgentFiles(pairing("suggest"), "f3", { files: [markdown] });
    const [proposal] = await listOpenProposals();
    const fileId = ((await previewAgentProposal(proposal.id))!.items[(declined as { itemIds: string[] }).itemIds[0]] as { assetId: string }).assetId.slice(8);
    await rejectAgentProposal(proposal.id);
    expect(await getPendingFile(fileId)).toBeUndefined();

    const waiting = await submitAgentFiles(pairing("suggest"), "f4", { files: [markdown, text] });
    const [, second] = (waiting as { itemIds: string[] }).itemIds;
    const [open] = await listOpenProposals();
    const decided = await applyAgentItemDecision(open.id, second, { collection: "Reading", tags: ["later"], note: null, trash: false });
    expect(decided.remaining).toBeGreaterThan(0);
    const saved = await getItem(second);
    expect(saved).toMatchObject({ type: "document", format: "text" });
    expect((await listCollections()).map((collection) => collection.name)).toEqual(["Reading"]);
    expect(await getItem((waiting as { itemIds: string[] }).itemIds[0])).toBeFalsy();
  });

  test("new notes keep the ID the agent was told, and can be reviewed and saved one at a time", async () => {
    const result = await submitAgentChange(pairing("suggest"), "n1", "save_note", { text: "# To do\n\n- Tests", title: "Job search to-do" });
    const itemId = (result as { itemId: string }).itemId;
    const [proposal] = await listOpenProposals();
    expect((await previewAgentProposal(proposal.id))!.items[itemId]).toMatchObject({ format: "markdown", title: "Job search to-do" });
    expect(Object.keys((await previewAgentProposal(proposal.id))!.items)).toEqual([itemId]);
    await applyAgentItemDecision(proposal.id, itemId, { collection: "Job search", tags: [], note: null, trash: false });
    expect(await getItem(itemId)).toMatchObject({ type: "note", format: "markdown", content: "# To do\n\n- Tests" });
    expect(await listOpenProposals()).toEqual([]);
  });

  test("files that aren't what they say are refused before anything is stored", async () => {
    await expect(submitAgentFiles(pairing("suggest"), "bad", { files: [{ name: "fake.pdf", type: "application/pdf", data: base64("not a pdf") }] })).rejects.toThrow("not a complete PDF");
    await expect(submitAgentFiles(pairing("suggest"), "bad2", { files: [{ name: "page.html", data: base64("<p>") }] })).rejects.toThrow("save_link");
    await expect(submitAgentFiles(pairing("read"), "bad3", { files: [markdown] })).rejects.toThrow("read-only");
    expect(await getDb().agentFiles.count()).toBe(0);
  });
});

describe("saving an agent's file again after Undo", () => {
  beforeEach(async () => {
    await deleteKeepallDatabase();
    // jsdom's File doesn't survive fake-indexeddb's structured clone; Node's Blob does.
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

  const files = {
    document: { name: "plan.md", type: "text/markdown", data: base64("# Plan\n\n- One\n") },
    image: { name: "hero.png", type: "image/png", data: base64("png bytes") },
    video: { name: "talk.mp4", type: "video/mp4", data: base64("mp4 bytes") },
  };
  type Kind = keyof typeof files;
  const kinds: Kind[] = ["document", "image", "video"];
  const decision = { collection: null as string | null, tags: [] as string[], note: null as string | null, trash: false };

  /** Suggests one file. With `more`, a second one stays undecided, so the review never closes and keeps its bytes. */
  async function suggest(kind: Kind, more = false, args: Record<string, unknown> = {}) {
    const result = await submitAgentFiles(pairing("suggest"), `again-${kind}`, { files: [files[kind], ...(more ? [text] : [])], ...args });
    const [id] = (result as { itemIds: string[] }).itemIds;
    const [proposal] = await listOpenProposals();
    return { id, proposalId: proposal.id };
  }

  async function savedBytes(id: string) {
    const item = await getItem(id);
    if (item?.type === "image") return Buffer.from((await getDb().assets.get(item.assetIds[0]))!.bytes).toString("base64");
    if (item?.type === "document") return Buffer.from((await getDb().documentAssets.get(item.assetId))!.bytes).toString("base64");
    if (item?.type === "video") return Buffer.from(await (await getDb().videoAssets.get(item.assetId))!.blob.arrayBuffer()).toString("base64");
    return undefined;
  }

  /** Every stored original belongs to an item, and a backup of the library can be imported. */
  async function expectWholeLibrary() {
    const db = getDb();
    const used = (await db.items.toArray()).flatMap((item) => (item.type === "image" ? item.assetIds : item.type === "document" || item.type === "video" ? [item.assetId] : []));
    const stored = [...await db.assets.toCollection().primaryKeys(), ...await db.documentAssets.toCollection().primaryKeys(), ...await db.videoAssets.toCollection().primaryKeys()];
    expect([...stored].sort()).toEqual([...used].sort());
    for (const id of await db.thumbnails.toCollection().primaryKeys()) expect(used).toContain(id);
    await expect(validateKeepallArchive(await exportKeepallArchive())).resolves.toBeDefined();
  }

  async function removeOriginals() {
    const db = getDb();
    await Promise.all([db.assets.clear(), db.documentAssets.clear(), db.videoAssets.clear()]);
  }

  test.each(kinds.flatMap((kind) => [[kind, "closed"], [kind, "still open"]] as const))("brings a %s back with its bytes when the review %s, and a second Undo works", async (kind, review) => {
    const { id, proposalId } = await suggest(kind, review === "still open");
    const first = await applyAgentItemDecision(proposalId, id, { ...decision, collection: "First", tags: ["one"] });
    expect(await getDb().agentFiles.count()).toBe(review === "closed" ? 0 : 2);
    await reopenAgentItem(proposalId, id, first.changeId);
    expect((await getDb().items.get(id))?.deletedAt).toBeDefined();

    const second = await applyAgentItemDecision(proposalId, id, { collection: "Second", tags: ["two"], note: "Read **this**", trash: false });
    const names = { collections: await listCollections(), tags: await listTags() };
    const item = (await getItem(id))!;
    expect(item).toMatchObject({ type: kind, [kind === "image" ? "caption" : "noteContent"]: "Read **this**", [kind === "image" ? "captionFormat" : "noteFormat"]: "markdown" });
    expect(item.collectionIds).toEqual([names.collections.find((row) => row.name === "Second")!.id]);
    expect(item.tagIds).toEqual([names.tags.find((row) => row.name === "two")!.id]);
    expect(await savedBytes(id)).toBe(files[kind].data);
    expect(await getDb().items.count()).toBe(1);
    await expectWholeLibrary();

    const undone = await reopenAgentItem(proposalId, id, second.changeId);
    expect(undone.kept).toEqual([]);
    expect(await getItem(id)).toBeNull();
    // Undo puts the trashed copy back as it was, so the collection only the second save used goes too.
    expect((await getDb().items.get(id))).toMatchObject({ deletedAt: expect.any(Number), collectionIds: [names.collections.find((row) => row.name === "First")!.id] });
    expect((await listCollections()).map((row) => row.name)).toEqual(["First"]);
    await expectWholeLibrary();

    await applyAgentItemDecision(proposalId, id, decision);
    expect(await savedBytes(id)).toBe(files[kind].data);
    expect((await getItem(id))?.collectionIds).toEqual([]);
    await expectWholeLibrary();
  });

  test("applying the whole review again brings the file back too", async () => {
    const { id, proposalId } = await suggest("video", false, { title: "Agent title" });
    const first = await applyAgentItemDecision(proposalId, id, decision);
    await getDb().items.update(id, { title: "My title" });
    await reopenAgentItem(proposalId, id, first.changeId);
    const applied = await applyAgentProposal(proposalId);
    expect(applied.skipped).toEqual([]);
    expect(await getItem(id)).toMatchObject({ type: "video", title: "Agent title" });
    expect(await savedBytes(id)).toBe(files.video.data);
    await undoAgentChange(applied.changeId!);
    expect(await getItem(id)).toBeNull();
    await expectWholeLibrary();
  });

  test("keeps the title and note the user gave the saved copy when the agent suggested none", async () => {
    const { id, proposalId } = await suggest("document");
    const first = await applyAgentItemDecision(proposalId, id, decision);
    await getDb().items.update(id, { title: "My title", noteContent: "My note" } as never);
    await reopenAgentItem(proposalId, id, first.changeId);
    await applyAgentItemDecision(proposalId, id, decision);
    expect(await getItem(id)).toMatchObject({ title: "My title", noteContent: "My note" });
  });

  test("undoing the second save after its first collection was deleted puts the copy back in Trash with no broken reference", async () => {
    const reading = await createCollection({ name: "Reading" });
    const { id, proposalId } = await suggest("document");
    const first = await applyAgentItemDecision(proposalId, id, { ...decision, collection: "Reading" });
    await reopenAgentItem(proposalId, id, first.changeId);
    const second = await applyAgentItemDecision(proposalId, id, decision);
    await deleteCollection(reading.id);
    await reopenAgentItem(proposalId, id, second.changeId);
    expect(await getDb().items.get(id)).toMatchObject({ deletedAt: expect.any(Number), collectionIds: [] });
    await expectWholeLibrary();
  });

  test.each(kinds)("saves a %s from its waiting bytes when the trashed copy lost its original", async (kind) => {
    const { id, proposalId } = await suggest(kind, true);
    const first = await applyAgentItemDecision(proposalId, id, decision);
    await reopenAgentItem(proposalId, id, first.changeId);
    await removeOriginals();
    const second = await applyAgentItemDecision(proposalId, id, { ...decision, collection: "Rescued" });
    expect(await savedBytes(id)).toBe(files[kind].data);
    expect((await getItem(id))?.collectionIds).toEqual([(await listCollections())[0].id]);
    expect(await getDb().items.count()).toBe(1);
    await expectWholeLibrary();
    await reopenAgentItem(proposalId, id, second.changeId);
    expect(await getItem(id)).toBeNull();
    await expectWholeLibrary();
  });

  test.each([["restored", false], ["saved from its bytes", true]])("a trashed video %s by two saves at once ends up in the library once", async (_how, lost) => {
    const { id, proposalId } = await suggest("video");
    const first = await applyAgentItemDecision(proposalId, id, decision);
    await reopenAgentItem(proposalId, id, first.changeId);
    if (lost) await removeOriginals();
    const item = (await getDb().items.get(id))!;
    const planned = { stepId: "s", item: { ...item, deletedAt: undefined }, files: [{ fileId: "f", name: "talk.mp4", mimeType: "video/mp4", kind: "video" as const, size: 9 }], tags: [] };
    const save = () => saveFileItems([planned], async () => new Uint8Array(Buffer.from(files.video.data, "base64")));
    const results = await Promise.all([save(), save()]);
    expect(results.flatMap((result) => result.failed)).toEqual([]);
    expect(results.flatMap((result) => result.records)).toHaveLength(1);
    expect(await getDb().items.count()).toBe(1);
    expect(await savedBytes(id)).toBe(files.video.data);
    await expectWholeLibrary();
  });

  test.each(kinds)("leaves a trashed %s untouched and says so when nothing can be saved", async (kind) => {
    const { id, proposalId } = await suggest(kind);
    const first = await applyAgentItemDecision(proposalId, id, decision);
    await reopenAgentItem(proposalId, id, first.changeId);
    await removeOriginals();
    const trashed = await getDb().items.get(id);
    await expect(applyAgentItemDecision(proposalId, id, decision)).rejects.toMatchObject({
      code: "files-not-saved", failures: [{ name: files[kind].name, code: "not-waiting", inTrash: true }],
      message: `Couldn't save ${files[kind].name}: The earlier copy is still in Trash. The file is no longer waiting in this browser. Ask the agent to save it again.`,
    });
    expect(await getDb().items.toArray()).toEqual([trashed]);
  });

  test("a save that fails while taking the trashed copy's place leaves that copy, and no extra one", async () => {
    const { id, proposalId } = await suggest("video", true);
    const first = await applyAgentItemDecision(proposalId, id, decision);
    await reopenAgentItem(proposalId, id, first.changeId);
    await removeOriginals();
    const trashed = await getDb().items.get(id);
    const failing = vi.spyOn(getDb().items, "add").mockImplementation(((item: { id: string }) => {
      if (item.id === id) throw new Error("Storage is full.");
      return getDb().items.put(item as never);
    }) as never);
    await expect(applyAgentItemDecision(proposalId, id, decision)).rejects.toThrow("Couldn't save talk.mp4: The earlier copy is still in Trash. Storage is full.");
    failing.mockRestore();
    expect(await getDb().items.toArray()).toEqual([trashed]);
    expect(await getDb().videoAssets.count()).toBe(0);
  });

  test("a file that fails to save stays up for review with its bytes, and saves on a retry", async () => {
    const { id, proposalId } = await suggest("document");
    vi.spyOn(getDb().documentAssets, "add").mockRejectedValueOnce(new Error("Storage is full."));
    await expect(applyAgentItemDecision(proposalId, id, decision)).rejects.toThrow("Couldn't save plan.md: Storage is full.");
    expect(await getItem(id)).toBeNull();
    expect((await listOpenProposals()).map((proposal) => proposal.id)).toEqual([proposalId]);
    expect(Object.keys((await previewAgentProposal(proposalId))!.items)).toEqual([id]);
    expect(await getDb().agentFiles.count()).toBe(1);

    expect((await applyAgentItemDecision(proposalId, id, decision)).remaining).toBe(0);
    expect(await savedBytes(id)).toBe(files.document.data);
    expect(await listOpenProposals()).toEqual([]);
    expect(await getDb().agentFiles.count()).toBe(0);
    await expectWholeLibrary();
  });

  test("applying everything leaves only the file that failed up for review, and a retry saves just that one", async () => {
    const agent = pairing("suggest");
    const [note, other] = [await createNote({ title: "Mine", content: "Body" }), await createNote({ title: "Other", content: "Body" })];
    await createCollection({ name: "Misc" });
    await submitAgentChange(agent, "move", "move_to_collection", { item_id: note.id, collection: "Work" });
    await submitAgentChange(agent, "tag", "tag_items", { item_ids: [note.id, other.id], tags: "later" });
    await submitAgentChange(agent, "note", "save_note", { text: "Agent idea" });
    await submitAgentChange(agent, "rename", "rename_collection", { collection: "Misc", new_name: "Inbox" });
    const result = await submitAgentFiles(agent, "files", { files: [files.document, text] });
    const [failing, saving] = (result as { itemIds: string[] }).itemIds;
    const [proposal] = await listOpenProposals();

    vi.spyOn(getDb().documentAssets, "add").mockRejectedValueOnce(new Error("Storage is full."));
    const first = await applyAgentProposal(proposal.id);
    expect(first.skipped).toMatchObject([{ reason: "Storage is full.", why: { kind: "saveFailed", failure: { itemId: failing } } }]);
    expect(await getItem(saving)).not.toBeNull();
    expect((await getDb().items.get(note.id))?.collectionIds).toHaveLength(1);

    // Only the failed file still waits: nothing applied shows again, as a suggestion or as a conflict.
    const [open] = await listOpenProposals();
    expect(open.requests.map((entry) => entry.id)).toEqual(["files"]);
    expect((await agentChangeStatus(agent.id)).open?.requests.map((entry) => entry.id)).toEqual(["files"]);
    const preview = (await previewAgentProposal(proposal.id))!;
    expect(Object.keys(preview.items)).toEqual([failing]);
    expect(preview.steps.flatMap((step) => step.issues)).toEqual([]);

    const before = await getDb().items.toArray();
    const second = await applyAgentProposal(proposal.id);
    expect(second.skipped).toEqual([]);
    expect(await savedBytes(failing)).toBe(files.document.data);
    expect((await getDb().items.toArray()).filter((item) => item.id !== failing)).toEqual(before);
    expect((await getDb().agentChanges.get(second.changeId!))!.records.map((record) => record.id)).toEqual([failing]);
    expect(await listOpenProposals()).toEqual([]);
    expect(await getDb().agentFiles.count()).toBe(0);
    await expectWholeLibrary();
  });

  test("a suggestion that arrives while files are saving stays up for review", async () => {
    const { id, proposalId } = await suggest("video");
    registerVideoPosterMaker(async () => {
      await submitAgentChange(pairing("suggest"), "late", "save_note", { text: "Late idea" });
      throw new Error("No poster");
    });
    await applyAgentProposal(proposalId);
    registerVideoPosterMaker(async () => { throw new Error("No poster"); });
    expect(await getItem(id)).not.toBeNull();
    const [open] = await listOpenProposals();
    expect(open.requests.map((entry) => entry.id)).toEqual(["late"]);
    await applyAgentProposal(open.id);
    expect((await getDb().items.toArray()).map((item) => item.type).sort()).toEqual(["note", "video"]);
  });

  test("Undo of one item after applying the rest puts only that item back up for review", async () => {
    const { id, proposalId } = await suggest("document", true);
    const first = await applyAgentItemDecision(proposalId, id, decision);
    await applyAgentProposal(proposalId);
    await reopenAgentItem(proposalId, id, first.changeId);
    expect(Object.keys((await previewAgentProposal(proposalId))!.items)).toEqual([id]);
  });

  test.each(kinds)("shows a trashed %s from its own file once the waiting bytes are gone", async (kind) => {
    const { id, proposalId } = await suggest(kind);
    const first = await applyAgentItemDecision(proposalId, id, { ...decision, collection: "First" });
    await reopenAgentItem(proposalId, id, first.changeId);
    const trashed = (await getDb().items.get(id))!;
    expect(await getDb().agentFiles.count()).toBe(0);
    const shown = (await previewAgentProposal(proposalId))!.items[id];
    // As saving leaves it: out of Trash, with the agent's organization, and its real file.
    expect(shown).toMatchObject(kind === "image" ? { assetIds: (trashed as { assetIds: string[] }).assetIds } : { assetId: (trashed as { assetId: string }).assetId });
    expect(shown.deletedAt).toBeUndefined();
    expect(shown.collectionIds).toEqual([]);
    // With no file left anywhere, it's the waiting file again, which the review reports as gone.
    await removeOriginals();
    expect(JSON.stringify((await previewAgentProposal(proposalId))!.items[id])).toContain("pending:");
  });

  test("a copy deleted for good can't come back once its bytes are gone, and the error doesn't mention Trash", async () => {
    const { id, proposalId } = await suggest("document");
    const first = await applyAgentItemDecision(proposalId, id, decision);
    await reopenAgentItem(proposalId, id, first.changeId);
    await permanentlyDeleteItem(id);
    await expect(applyAgentItemDecision(proposalId, id, decision)).rejects.toThrow("Couldn't save plan.md: The file is no longer waiting");
    expect(await getDb().items.count()).toBe(0);
  });
});

describe("when waiting files are deleted", () => {
  type Mode = "shared" | "exclusive";
  /** Web Locks across tabs, as far as reviews use them: shared holds, and `ifAvailable` for the clean-up. */
  function stubLocks() {
    const held: Mode[] = [];
    const request = async (_name: string, options: { mode?: Mode; ifAvailable?: boolean }, action: (lock: object | null) => unknown) => {
      const mode = options.mode ?? "exclusive";
      if (options.ifAvailable && held.length) return action(null);
      held.push(mode);
      try {
        return await action({ mode });
      } finally {
        held.splice(held.indexOf(mode), 1);
      }
    };
    vi.stubGlobal("navigator", { locks: { request } });
    return { held };
  }
  const waiting = () => getDb().agentFiles.count();
  const leaveOut = { collection: null, tags: [], note: null, trash: true };

  beforeEach(async () => {
    await deleteKeepallDatabase();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test.each([["with", true], ["without", false]])("a decided review keeps them until it closes, %s Web Locks", async (_how, locks) => {
    if (locks) stubLocks();
    const close = holdReviewFiles();
    const result = await submitAgentFiles(pairing("suggest"), "w1", { files: [text] });
    const [id] = (result as { itemIds: string[] }).itemIds;
    const [proposal] = await listOpenProposals();
    expect((await applyAgentItemDecision(proposal.id, id, leaveOut)).remaining).toBe(0);
    expect(await waiting()).toBe(1);
    await reopenAgentItem(proposal.id, id);
    await applyAgentItemDecision(proposal.id, id, { ...leaveOut, trash: false });
    expect(await getItem(id)).toMatchObject({ type: "document", title: "notes" });
    expect(await waiting()).toBe(1);
    close();
    await vi.waitFor(async () => expect(await waiting()).toBe(0));
  });

  test("a review in another tab keeps them, and once that tab is gone the next clean-up takes them", async () => {
    const { held } = stubLocks();
    held.push("shared");
    await submitAgentFiles(pairing("suggest"), "w2", { files: [text] });
    await rejectAgentProposal((await listOpenProposals())[0].id);
    await cleanUpReviewedFiles();
    expect(await waiting()).toBe(1);
    // The browser lets go of a closed or crashed tab's lock.
    held.pop();
    await cleanUpReviewedFiles();
    expect(await waiting()).toBe(0);
  });

  test("a clean-up leaves files that still wait for a decision", async () => {
    await submitAgentFiles(pairing("suggest"), "w3", { files: [text, markdown] });
    await cleanUpReviewedFiles();
    expect(await waiting()).toBe(2);
    await rejectAgentProposal((await listOpenProposals())[0].id);
    expect(await waiting()).toBe(0);
  });
});
