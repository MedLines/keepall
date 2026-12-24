import { beforeEach, describe, expect, test } from "vitest";
import {
  agentChangeStatus, applyAgentItemDecision, applyAgentProposal, listAgentChanges, listOpenProposals, previewAgentProposal, rejectAgentProposal,
  reopenAgentItem, submitAgentChange, undoAgentChange,
} from "./agent-changes";
import type { AgentPairing } from "./agent-pairings";
import { putAsset } from "./assets";
import { exportKeepallArchive, validateKeepallArchive } from "./backup-archive";
import { createCollection, deleteCollection, listCollections } from "./collections";
import { deleteKeepallDatabase, getDb } from "./db";
import {
  assignCollectionToItem, assignTagToItem, createImage, createLink, createNote, deleteItem, emptyTrash, getItem, listItems, permanentlyDeleteItem, removeImageAssetAtIndex,
  replaceImageAssetAtIndex, saveNoteWithImages, updateNote,
} from "./items";
import { createTag, deleteTag, listTags } from "./tags";

const pairing = (access: AgentPairing["access"]): AgentPairing => ({ id: `pairing-${access}`, relayUrl: "http://localhost:8787", agentName: "Claude Code", pairKey: new Uint8Array(32), createdAt: 1, access });

async function notes(count: number) {
  const created = [];
  for (let index = 0; index < count; index += 1) created.push(await createNote({ title: `Note ${index}`, content: `Body ${index}` }));
  return created;
}

describe("agent changes", () => {
  beforeEach(async () => {
    await deleteKeepallDatabase();
  });

  test("a read-only agent is refused with a way forward", async () => {
    await expect(submitAgentChange(pairing("read"), "r1", "save_note", { text: "x" })).rejects.toThrow("read-only access");
    await expect(submitAgentChange({ ...pairing("read"), access: undefined }, "r1", "save_note", { text: "x" })).rejects.toThrow("read-only");
  });

  test("small changes apply at once, keep a before-copy, and retries don't apply twice", async () => {
    const [note] = await notes(1);
    const first = await submitAgentChange(pairing("change"), "req-1", "tag_items", { item_id: note.id, tags: "ideas" });
    expect(first).toMatchObject({ status: "applied", steps: ['Tags on "Note 0": add "ideas"'] });
    const retry = await submitAgentChange(pairing("change"), "req-1", "tag_items", { item_id: note.id, tags: "ideas" });
    expect(retry).toEqual({ ...first, notes: [] });
    expect(await listTags()).toHaveLength(1);
    const [entry] = await listAgentChanges();
    expect(entry.records.find((record) => record.id === note.id)?.before).toMatchObject({ tagIds: [] });
  });

  test("suggestions collect into one proposal, and the chosen ones apply as one change", async () => {
    const items = await notes(3);
    const agent = pairing("suggest");
    const first = await submitAgentChange(agent, "s1", "move_to_collection", { item_ids: [items[0].id, items[1].id], collection: "Ideas" });
    const second = await submitAgentChange(agent, "s2", "add_note", { item_id: items[2].id, text: "Follow up" });
    expect(first).toMatchObject({ status: "waiting_for_review", pending: 1 });
    expect(second).toMatchObject({ status: "waiting_for_review", pending: 2, proposalId: (first as { proposalId: string }).proposalId });
    expect(await listCollections()).toEqual([]);

    const [proposal] = await listOpenProposals();
    const preview = await previewAgentProposal(proposal.id);
    const noteKey = preview!.steps[1].effects[0].key;
    expect(Object.keys(preview!.items).sort()).toEqual([items[0].id, items[1].id, items[2].id].sort());
    const result = await applyAgentProposal(proposal.id, [noteKey, `${items[1].id}#collection`]);
    expect(result).toMatchObject({ applied: ['Move "Note 0" to "Ideas" (new collection)'], skipped: [{ reason: "Not chosen" }], backup: { status: "off" } });
    expect((await getItem(items[1].id))?.collectionIds).toEqual([]);
    expect((await listCollections()).map((collection) => collection.name)).toEqual(["Ideas"]);
    expect((await getItem(items[2].id))?.type === "note" && (await getItem(items[2].id))).toMatchObject({ content: "Body 2" });
    expect(await listOpenProposals()).toEqual([]);

    const status = await agentChangeStatus(agent.id);
    expect(status.open).toBeUndefined();
    expect(status.decided[0].result?.changeId).toBe(result.changeId);
  });

  test("a suggestion skips items the user changed after it was made", async () => {
    const [note] = await notes(1);
    await submitAgentChange(pairing("suggest"), "s1", "move_to_trash", { item_id: note.id });
    await updateNote(note.id, { content: "Edited by me" });
    const [proposal] = await listOpenProposals();
    const result = await applyAgentProposal(proposal.id);
    expect(result.applied).toEqual([]);
    expect(result.skipped[0].reason).toContain("changed in Keepall after this was suggested");
    expect(await getItem(note.id)).not.toBeNull();
  });

  test("large changes from a 'change' agent still wait for review", async () => {
    const items = await notes(11);
    const result = await submitAgentChange(pairing("change"), "big", "tag_items", { item_ids: items.map((item) => item.id), tags: "batch" });
    expect(result.status).toBe("waiting_for_review");
  });

  test("undo restores the library and keeps the user's later edits", async () => {
    const items = await notes(2);
    await createCollection({ name: "Keep" });
    const applied = await submitAgentChange(pairing("change"), "u1", "move_to_collection", { item_ids: items.map((item) => item.id), collection: "Agent picks" });
    if (applied.status !== "applied") throw new Error("expected applied");
    await updateNote(items[1].id, { content: "Changed after" });
    await getDb().items.update(items[1].id, { collectionIds: [(await listCollections()).find((collection) => collection.name === "Keep")!.id] });

    const undo = await undoAgentChange(applied.changeId);
    expect(undo.kept).toEqual(['"Note 1" was changed again after the agent\'s edit, so it was left as it is']);
    expect(undo.keptNotes).toEqual([{ kind: "itemEdited", title: "Note 1", itemId: expect.any(String) }]);
    expect((await getItem(items[0].id))?.collectionIds).toEqual([]);
    expect((await listCollections()).map((collection) => collection.name)).toEqual(["Keep"]);
    expect(await undoAgentChange(applied.changeId)).toEqual({ restored: 0, kept: undo.kept, keptNotes: undo.keptNotes });
  });

  test("a missing change fails with a code the review can put in words", async () => {
    await expect(undoAgentChange("gone")).rejects.toMatchObject({ code: "change-not-found", changeId: "gone", message: "No change has the ID gone. Call check_changes for recent change IDs." });
  });

  test("declining a proposal changes nothing", async () => {
    await submitAgentChange(pairing("suggest"), "d1", "save_note", { text: "Agent idea" });
    const [proposal] = await listOpenProposals();
    await rejectAgentProposal(proposal.id);
    expect(await listItems()).toEqual([]);
    expect((await agentChangeStatus("pairing-suggest")).decided[0].status).toBe("rejected");
  });
});

describe("one item at a time", () => {
  beforeEach(async () => {
    await deleteKeepallDatabase();
  });

  test("an adjusted decision applies for one item, the rest stay open, and undo reopens it", async () => {
    const items = await notes(2);
    const agent = pairing("suggest");
    await submitAgentChange(agent, "s1", "move_to_collection", { item_ids: items.map((item) => item.id), collection: "Ideas" });
    await submitAgentChange(agent, "s2", "tag_items", { item_ids: items.map((item) => item.id), tags: "agent tag" });
    const [proposal] = await listOpenProposals();

    // The reviewer keeps the collection but swaps the agent's tag for their own.
    const first = await applyAgentItemDecision(proposal.id, items[0].id, { collection: "Ideas", tags: ["mine"], note: null, trash: false });
    expect(first.remaining).toBe(2);
    expect((await getItem(items[0].id))?.collectionIds).toHaveLength(1);
    expect((await listTags()).map((tag) => tag.name)).toEqual(["mine"]);
    const preview = await previewAgentProposal(proposal.id);
    expect(Object.keys(preview!.items)).toEqual([items[1].id]);

    await reopenAgentItem(proposal.id, items[0].id, first.changeId);
    expect((await getItem(items[0].id))?.collectionIds).toEqual([]);
    expect(Object.keys((await previewAgentProposal(proposal.id))!.items).sort()).toEqual(items.map((item) => item.id).sort());

    await applyAgentItemDecision(proposal.id, items[0].id, { collection: "Ideas", tags: [], note: null, trash: false });
    const last = await applyAgentItemDecision(proposal.id, items[1].id, { collection: null, tags: [], note: null, trash: false });
    expect(last.remaining).toBe(0);
    expect(await listOpenProposals()).toEqual([]);
  });
});

describe("suggestions and background updates", () => {
  beforeEach(async () => {
    await deleteKeepallDatabase();
  });

  test("a fetched link preview doesn't invalidate a suggestion", async () => {
    const link = { id: "site", type: "link", title: "Studio", url: "https://studio.example/", noteContent: "", previewTitle: "", previewDescription: "", previewImageUrl: "", previewAssetId: null, previewStatus: "idle", tagIds: [], collectionIds: [], createdAt: 1, updatedAt: 1 };
    await getDb().items.put(link as never);
    await submitAgentChange(pairing("suggest"), "s1", "move_to_collection", { item_id: "site", collection: "Sites" });
    await getDb().items.update("site", { previewTitle: "Studio home", previewStatus: "ready", updatedAt: 50 } as never);
    const [proposal] = await listOpenProposals();
    expect((await previewAgentProposal(proposal.id))!.steps[0]).toMatchObject({ status: "planned", notes: [] });
  });
});

describe("undo after the user deleted what an item was in", () => {
  beforeEach(async () => {
    await deleteKeepallDatabase();
  });

  test("a move back to a deleted collection leaves the item in Unsorted, says so, and backups still import", async () => {
    const [note, other] = await notes(2);
    const old = await createCollection({ name: "Old" });
    await assignCollectionToItem(note.id, old.id);
    const moved = await submitAgentChange(pairing("change"), "m1", "move_to_collection", { item_ids: [note.id, other.id], collection: "New" });
    if (moved.status !== "applied") throw new Error("expected applied");
    await deleteCollection(old.id);

    const undo = await undoAgentChange(moved.changeId);
    await expect(validateKeepallArchive(await exportKeepallArchive())).resolves.toBeDefined();
    expect(undo.keptNotes).toEqual([{ kind: "collectionGone", title: "Note 0", itemId: note.id }]);
    expect(undo.kept).toEqual(['"Note 0" was put back in Unsorted because its old collection no longer exists']);
    const item = await getItem(note.id);
    expect(item?.collectionIds).toEqual([]);
    expect(item).not.toHaveProperty("collectionAddedAt");
    expect(await listCollections()).toEqual([]);
  });

  test("a tag deleted since isn't put back, the others are, and backups still import", async () => {
    const [note] = await notes(1);
    const gone = await createTag({ name: "gone" });
    const stays = await createTag({ name: "stays" });
    await assignTagToItem(note.id, gone.id);
    await assignTagToItem(note.id, stays.id);
    const tagged = await submitAgentChange(pairing("change"), "t1", "tag_items", { item_id: note.id, remove: ["gone", "stays"] });
    if (tagged.status !== "applied") throw new Error("expected applied");
    await deleteTag(gone.id);

    const undo = await undoAgentChange(tagged.changeId);
    await expect(validateKeepallArchive(await exportKeepallArchive())).resolves.toBeDefined();
    expect(undo.keptNotes).toEqual([{ kind: "tagsGone", title: "Note 0", count: 1, itemId: note.id }]);
    expect((await getItem(note.id))?.tagIds).toEqual([stays.id]);
  });
});

describe("links agents save", () => {
  beforeEach(async () => {
    await deleteKeepallDatabase();
  });

  test("keep the address the agent gave, match a saved page by its key, and save once on a retry", async () => {
    const url = "https://www.example.com:8443/app/?tab=1#/settings";
    const first = await submitAgentChange(pairing("change"), "l1", "save_link", { url });
    const retry = await submitAgentChange(pairing("change"), "l1", "save_link", { url });
    expect(retry).toMatchObject({ status: "applied", changeId: (first as { changeId: string }).changeId });
    expect(await listItems()).toMatchObject([{ type: "link", url }]);

    // The same key: no www, no hash.
    const again = await submitAgentChange(pairing("change"), "l2", "save_link", { url: "https://example.com:8443/app?tab=1", tags: "seen" });
    expect(again).toMatchObject({ status: "applied" });
    expect(await listItems()).toMatchObject([{ url, tagIds: [(await listTags())[0].id] }]);
  });

  test("an address with a port and no scheme is saved, and never blocks the other suggestions", async () => {
    const agent = pairing("suggest");
    const saved = await createLink({ url: "https://nas.example:8443/" });
    const [note] = await notes(1);
    // The page is in the library when the agent asks, and gone by the time the user reviews.
    await submitAgentChange(agent, "l1", "save_link", { url: "nas.example:8443", tags: "home" });
    await submitAgentChange(agent, "l2", "tag_items", { item_id: note.id, tags: "seen" });
    await deleteItem(saved.id);

    const [proposal] = await listOpenProposals();
    expect((await previewAgentProposal(proposal.id))!.steps.map((step) => step.status)).toEqual(["planned", "planned"]);
    const one = await applyAgentItemDecision(proposal.id, note.id, { collection: null, tags: ["seen"], note: null, trash: false });
    expect(one.remaining).toBe(1);
    expect((await applyAgentProposal(proposal.id)).skipped).toEqual([]);
    expect((await listItems()).filter((item) => item.type === "link")).toMatchObject([{ url: "https://nas.example:8443/" }]);
  });
});

describe("pictures in the text agents write", () => {
  beforeEach(async () => {
    await deleteKeepallDatabase();
  });

  const line = (id: string) => `![Chart](keepall-image:${id})`;
  const gone = "[Chart](keepall-image:gone)";
  const picture = () => putAsset({ bytes: new Uint8Array([1, 2, 3]), mimeType: "image/png" });

  test("one that isn't stored stays as words in every kind of note, and backups still work", async () => {
    const stored = await picture();
    const text = `Before\n${line("gone")}\n${line(stored.id)}\nAfter`;
    const written = `Before\n${gone}\n${line(stored.id)}\nAfter`;
    const [note] = await notes(1);
    const link = await createLink({ url: "https://example.com/" });
    const image = await createImage({ assets: [{ bytes: new Uint8Array([4]), mimeType: "image/png" }], caption: "" });
    const agent = pairing("change");
    await submitAgentChange(agent, "p1", "save_note", { text, title: "Saved" });
    await submitAgentChange(agent, "p2", "add_note", { item_id: note.id, text });
    await submitAgentChange(agent, "p3", "add_note", { item_id: link.id, text });
    await submitAgentChange(agent, "p4", "add_note", { item_id: image.id, text });
    await submitAgentChange(agent, "p5", "save_link", { url: "https://example.com/new", note: text });
    await submitAgentChange(agent, "p6", "save_link", { url: "https://example.com/", note: text });

    const items = await listItems();
    expect(items.find((item) => item.title === "Saved")).toMatchObject({ content: written });
    expect(await getItem(note.id)).toMatchObject({ content: `Body 0\n\n${written}` });
    expect(await getItem(link.id)).toMatchObject({ noteContent: `${written}\n\n${written}` });
    expect(await getItem(image.id)).toMatchObject({ caption: written });
    expect(items.find((item) => item.type === "link" && item.id !== link.id)).toMatchObject({ noteContent: written });
    await expect(validateKeepallArchive(await exportKeepallArchive())).resolves.toBeDefined();
  });

  test("a suggestion checks the pictures again when it applies", async () => {
    const stored = await picture();
    await submitAgentChange(pairing("suggest"), "q1", "save_note", { text: line(stored.id) });
    await getDb().assets.delete(stored.id);
    const [proposal] = await listOpenProposals();
    await applyAgentProposal(proposal.id);
    expect(await listItems()).toMatchObject([{ content: `[Chart](keepall-image:${stored.id})` }]);
    await expect(exportKeepallArchive()).resolves.toBeDefined();
  });

  test("one the note already had stays as it is", async () => {
    const [note] = await notes(1);
    await getDb().items.update(note.id, { content: line("lost") } as never);
    await submitAgentChange(pairing("change"), "k1", "add_note", { item_id: note.id, text: `Intro\n${line("lost")}\n${line("gone")}`, replace: true });
    expect(await getItem(note.id)).toMatchObject({ content: `Intro\n${line("lost")}\n${gone}` });
  });
});

describe("undo after a picture was deleted", () => {
  beforeEach(async () => {
    await deleteKeepallDatabase();
  });

  const png = { bytes: new Uint8Array([1, 2, 3]), mimeType: "image/png" };
  const other = { bytes: new Uint8Array([9]), mimeType: "image/png" };
  const replaceText = async (id: string, requestId = "r1") => {
    const result = await submitAgentChange(pairing("change"), requestId, "add_note", { item_id: id, text: "Agent text", replace: true });
    if (result.status !== "applied") throw new Error("expected applied");
    return result.changeId;
  };
  /** A note with a picture that an image item shares, since the same bytes are stored once. */
  async function sharedPicture(images = [png]) {
    const image = await createImage({ assets: images });
    const note = await createNote({ content: "Look" });
    const { content } = await saveNoteWithImages(note.id, { content: "Look\n\n![Chart](keepall-image:upload)" }, [{ id: "upload", ...png }]);
    return { image, note, content, pictureId: image.assetIds[0] };
  }

  test.each<[string, typeof png[], (id: string) => Promise<unknown>]>([
    ["deleted permanently", [png], async (id) => { await deleteItem(id); await permanentlyDeleteItem(id); }],
    ["emptied from Trash", [png], async (id) => { await deleteItem(id); await emptyTrash([id]); }],
    ["removed from its gallery", [png, other], (id) => removeImageAssetAtIndex(id, 0)],
    ["replaced in its gallery", [png, other], (id) => replaceImageAssetAtIndex(id, 0, { bytes: new Uint8Array([7]), mimeType: "image/png" })],
  ])("the picture an agent's change took out of a note stays for Undo when its last item is %s", async (_name, images, remove) => {
    const { image, note, content } = await sharedPicture(images);
    const changeId = await replaceText(note.id);
    await remove(image.id);

    expect(await undoAgentChange(changeId)).toMatchObject({ restored: 1, kept: [] });
    expect(await getItem(note.id)).toMatchObject({ content });
    await expect(validateKeepallArchive(await exportKeepallArchive())).resolves.toBeDefined();
  });

  test("a picture that is gone already comes back as words, Undo says so, and backups still work", async () => {
    const { note, pictureId } = await sharedPicture();
    const changeId = await replaceText(note.id);
    await getDb().assets.delete(pictureId);
    await getDb().items.where("type").equals("image").delete();

    const undo = await undoAgentChange(changeId);
    expect(await getItem(note.id)).toMatchObject({ content: `Look\n\n[Chart](keepall-image:${pictureId})` });
    await expect(validateKeepallArchive(await exportKeepallArchive())).resolves.toBeDefined();
    expect(undo.keptNotes).toEqual([{ kind: "picturesGone", title: "Look", count: 1, itemId: note.id }]);
    expect(undo.kept).toEqual(['"Look" was put back without 1 picture that no longer exists']);
  });

  test("deleting the note itself permanently still deletes its picture", async () => {
    const { image, note } = await sharedPicture();
    await replaceText(note.id);
    for (const id of [image.id, note.id]) { await deleteItem(id); await permanentlyDeleteItem(id); }
    expect(await getDb().assets.count()).toBe(0);
  });

  test("a picture the user takes out of a note goes, though an agent had tagged that note", async () => {
    const { image, note } = await sharedPicture();
    await deleteItem(image.id);
    await permanentlyDeleteItem(image.id);
    await submitAgentChange(pairing("change"), "tag", "tag_items", { item_id: note.id, tags: "ideas" });
    expect(await getDb().assets.count()).toBe(1);
    await updateNote(note.id, { content: "No picture" });
    expect(await getDb().assets.count()).toBe(0);
  });

  test("a picture only the agent's text showed goes when that text is undone", async () => {
    const { image, note, pictureId } = await sharedPicture();
    const target = await createNote({ content: "Plan" });
    const added = await submitAgentChange(pairing("change"), "own", "add_note", { item_id: target.id, text: `![Chart](keepall-image:${pictureId})` });
    if (added.status !== "applied") throw new Error("expected applied");
    for (const id of [image.id, note.id]) { await deleteItem(id); await permanentlyDeleteItem(id); }
    expect(await getDb().assets.count()).toBe(1);
    await undoAgentChange(added.changeId);
    expect(await getItem(target.id)).toMatchObject({ content: "Plan" });
    expect(await getDb().assets.count()).toBe(0);
  });

  test("a picture kept only for Undo goes once Undo leaves the note as it is", async () => {
    const { image, note } = await sharedPicture();
    const changeId = await replaceText(note.id);
    await deleteItem(image.id);
    await permanentlyDeleteItem(image.id);
    expect(await getDb().assets.count()).toBe(1);
    await updateNote(note.id, { content: "My later text" });
    await undoAgentChange(changeId);
    expect(await getItem(note.id)).toMatchObject({ content: "My later text" });
    expect(await getDb().assets.count()).toBe(0);
  });

  test("a picture kept only for Undo goes when the change leaves the list of changes", async () => {
    const { image, note } = await sharedPicture();
    const changeId = await replaceText(note.id);
    await deleteItem(image.id);
    await permanentlyDeleteItem(image.id);
    const entry = (await getDb().agentChanges.get(changeId))!;
    await getDb().agentChanges.bulkAdd(Array.from({ length: 199 }, (_, index) => ({ ...entry, id: `later-${index}`, requestId: `later-${index}`, createdAt: entry.createdAt + 1 + index, records: [] })));
    expect(await getDb().assets.count()).toBe(1);
    await submitAgentChange(pairing("change"), "last", "save_note", { text: "One more" });
    expect(await getDb().agentChanges.get(changeId)).toBeUndefined();
    expect(await getDb().assets.count()).toBe(0);
  });
});
