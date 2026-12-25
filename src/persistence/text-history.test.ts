import { Blob as NodeBlob, File as NodeFile } from "node:buffer";
import { BlobReader, TextReader, TextWriter, Uint8ArrayReader, Uint8ArrayWriter, ZipReader, ZipWriter } from "@zip.js/zip.js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { itemFingerprint } from "@/domain/agent-changes";
import { normalizeItem, type Item } from "@/domain/item";
import { fileEntry, isPutBack, TEXT_HISTORY_LIMIT, versionEntry, writtenTextOf, type WithTextHistory } from "@/domain/text-history";
import { matchesSearchQuery } from "@/domain/search";
import { submitAgentChange, undoAgentChange } from "./agent-changes";
import { runAgentTool } from "./agent-tools";
import { listItemsCreatedAfter, readLibrarySummary } from "./analytics-items";
import { saveLinkArticle } from "./articles";
import { exportKeepallBackup } from "./backup";
import { exportKeepallArchive, importKeepallArchiveMerge, importKeepallArchiveReplace, prepareBackupFile, validateKeepallArchive } from "./backup-archive";
import { createCollection, deleteCollection } from "./collections";
import { contextPackFromSnapshot, readContextPackSnapshot } from "./context-pack-archive";
import { getDb } from "./db";
import { createDocument, getDocumentOriginal, updateDocument } from "./documents";
import { getCaptureCollections, moveCaptureToCollection, updateCaptureTag } from "./extension-collections";
import { getExtensionOrganizationOptions, saveExtensionLink } from "./extension-capture";
import { undoExtensionCapture } from "./extension-capture-undo";
import { saveExtensionSelection } from "./extension-selection";
import { saveImageAnalysis } from "./image-analysis";
import {
  appendImageAssetToItem, assignCollectionToItem, assignTagToItem, clearCollectionOnItem, clearCollectionsOnItems, createImage, createLink, createNote,
  deleteItem, getItem, listItems, listNotes, listTrashedItems, removeImageAssetAtIndex, replaceImageAssetAtIndex, replaceItemTagsByNames, restoreItem,
  saveLinkPreviewResult, saveNoteWithImages, setItemTagIds, setLinkPreviewPending, unassignTagFromItem, updateImage, updateLink, updateNote,
} from "./items";
import { createTag, deleteTag } from "./tags";
import { applyUnsortedReviewAction, undoUnsortedReviewAction } from "./unsorted-review";
import { createVideo, updateVideoDetails } from "./videos";

const URL_ONE = "https://example.com/one";
const bytes = (text: string) => new TextEncoder().encode(text);
const png = (name: string) => ({ bytes: bytes(name), mimeType: "image/png" });
const pairing = { id: "pairing", relayUrl: "x", agentName: "Agent", pairKey: new Uint8Array(32), createdAt: 1, access: "change" } as const;

beforeEach(() => {
  vi.stubGlobal("Blob", NodeBlob);
  vi.stubGlobal("File", NodeFile);
});
afterEach(() => { vi.unstubAllGlobals(); });

const row = async (id: string) => await getDb().items.get(id) as WithTextHistory<Item>;
const historyOf = async (id: string) => (await row(id)).earlierTexts ?? [];

/** One item of each type, each edited once, so each has a list. */
async function editedItems() {
  const note = await createNote({ content: "First" });
  const link = await createLink({ url: URL_ONE, noteContent: "First" });
  const image = await createImage({ assets: [png("one"), png("two")], caption: "First" });
  const video = await createVideo(new File([bytes("clip")], "clip.mp4", { type: "video/mp4" }), null, "Clip", { content: "First", format: "plain" });
  const document = await createDocument({ fileName: "a.md", bytes: bytes("First file"), noteContent: "First" });
  const saved = [
    await updateNote(note.id, { content: "Second" }),
    await updateLink(link.id, { url: URL_ONE, noteContent: "Second" }),
    await updateImage(image.id, { caption: "Second" }),
    await updateVideoDetails(video.id, { title: "Clip", noteContent: "Second", noteFormat: "plain" }),
    await updateDocument(document.id, { title: "a", noteContent: "Second", content: "Second file" }),
  ];
  return { note, link, image, video, document, saved, all: [note, link, image, video, document] as Item[] };
}
type Items = Awaited<ReturnType<typeof editedItems>>;

test("an edit records the text it replaces, and a new item has no list", async () => {
  const added = await createNote({ content: "New" });
  expect("earlierTexts" in await row(added.id)).toBe(false);
  const { all, document } = await editedItems();
  for (const { id, type } of all) {
    expect(await historyOf(id), type).toEqual(id === document.id ? [versionEntry("First"), fileEntry(await firstFile())] : [versionEntry("First")]);
  }
  await updateNote(added.id, { content: "New " });
  expect(await historyOf(added.id)).not.toContain(versionEntry("New"));
});

async function firstFile() {
  const digest = await crypto.subtle.digest("SHA-256", bytes("First file"));
  return [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, "0")).join("");
}

describe("no write shortens the list", () => {
  const tag = async () => (await createTag({ name: "Tag" })).id;
  const collection = async () => (await createCollection({ name: "Reading" })).id;
  const writes: Record<string, (items: Items) => Promise<unknown>> = {
    "tags on every type": async ({ all }) => {
      const id = await tag();
      for (const item of all) { await assignTagToItem(item.id, id); await unassignTagFromItem(item.id, id); await setItemTagIds(item.id, [id]); await replaceItemTagsByNames(item.id, ["Other"]); }
      await assignTagToItem(all[0].id, id);
      await deleteTag(id);
    },
    "collections on every type": async ({ all }) => {
      const id = await collection();
      for (const item of all) { await assignCollectionToItem(item.id, id); await clearCollectionOnItem(item.id); await assignCollectionToItem(item.id, id); }
      await clearCollectionsOnItems([all[0].id]);
      await deleteCollection(id);
    },
    "Trash and back": async ({ all }) => { for (const item of all) { await deleteItem(item.id); await restoreItem(item.id); } },
    "a deleted collection that trashes its items": async ({ all }) => {
      const id = await collection();
      for (const item of all) await assignCollectionToItem(item.id, id);
      await deleteCollection(id, "trash");
    },
    "Unsorted review and its undo": async ({ all }) => {
      const [tagId, collectionId] = [await tag(), await collection()];
      for (const item of all) for (const action of [{ kind: "tag", tagId }, { kind: "file", collectionId }] as const) {
        const { undo } = await applyUnsortedReviewAction(item.id, action);
        await undoUnsortedReviewAction(undo!);
      }
    },
    "link previews, articles and a link that becomes a note": async ({ link }) => {
      await setLinkPreviewPending(link.id);
      await saveLinkPreviewResult(link.id, { status: "ready", title: "T", description: "", imageUrl: "" });
      await saveLinkArticle(link.id, URL_ONE, { title: "Story", text: "Body", sourceUrl: URL_ONE, capturedAt: 1, content: [{ tag: "p", children: [{ text: "Body" }] }] });
      await updateLink(link.id, { url: "" });
    },
    "pictures of an image item": async ({ image }) => {
      await saveImageAnalysis(image.id, { assetId: (await getItem(image.id) as typeof image).assetIds[0], palette: ["#111111"] });
      await appendImageAssetToItem(image.id, png("three"));
      await replaceImageAssetAtIndex(image.id, 0, png("four"));
      await removeImageAssetAtIndex(image.id, 1);
    },
    "the extension": async ({ link }) => {
      await saveExtensionSelection({ captureId: crypto.randomUUID(), url: URL_ONE, title: "", text: "Selected" });
      await saveExtensionLink({ captureId: crypto.randomUUID(), url: URL_ONE, title: "Named" } as Parameters<typeof saveExtensionLink>[0]);
      await updateCaptureTag(link.id, { tagName: "Tag", assigned: true, expectedTagIds: [] });
      await moveCaptureToCollection(link.id, null, [], "Reading");
    },
    "agents and Undo": async ({ all }) => {
      for (const [index, item] of all.entries()) {
        const { changeId } = await submitAgentChange(pairing, `request ${index}`, "add_note", { item_id: item.id, text: "Agent", replace: true }) as { changeId: string };
        expect(await historyOf(item.id)).toContain(versionEntry("Second"));
        await undoAgentChange(changeId);
        expect(writtenTextOf(await row(item.id))).toBe("Second");
        expect(await historyOf(item.id)).toContain(versionEntry("Agent"));
      }
    },
    "an older copy of the row, written whole": async ({ all }) => {
      await getDb().items.bulkPut(all);
      for (const item of all) await getDb().items.put(normalizeItem(await row(item.id)));
    },
    "update and modify": async ({ all }) => {
      for (const item of all) await getDb().items.update(item.id, { title: "Named" });
      await getDb().items.toCollection().modify((item) => { delete (item as WithTextHistory<Item>).earlierTexts; });
    },
  };

  test.each(Object.entries(writes))("%s", async (_name, write) => {
    const items = await editedItems();
    const before = new Map(await Promise.all(items.all.map(async ({ id }) => [id, await historyOf(id)] as const)));
    await write(items);
    for (const { id, type } of items.all) expect(await historyOf(id), type).toEqual(expect.arrayContaining(before.get(id)!));
  });
});

test("the list stops growing at its limit and keeps the latest texts", async () => {
  const note = await createNote({ content: "Edit 0" });
  for (let edit = 1; edit <= TEXT_HISTORY_LIMIT + 5; edit += 1) await updateNote(note.id, { content: `Edit ${edit}` });
  // The list was cut, so the current text has an entry of its own, in case it was here before.
  const replaced = async () => (await historyOf(note.id)).slice(1).filter((entry) => !isPutBack(entry));
  expect(await replaced()).toHaveLength(TEXT_HISTORY_LIMIT);
  expect(await replaced()).toContain(versionEntry(`Edit ${TEXT_HISTORY_LIMIT}`));
  expect(await replaced()).not.toContain(versionEntry("Edit 4"));
  expect(JSON.stringify(await historyOf(note.id)).length).toBeLessThan(1_500);
});

test("an item saved without another text says that this release keeps lists", async () => {
  const note = await createNote({ content: "Same" });
  await getDb().items.put({ ...note, title: "Named", updatedAt: note.updatedAt + 5 });
  expect(await historyOf(note.id)).toHaveLength(1);
  await getDb().items.put({ ...note, title: "Again", updatedAt: note.updatedAt + 9 });
  expect(await historyOf(note.id)).toHaveLength(1);
});

test("saving an image again under its ID returns it without its list", async () => {
  const input = { id: "file", assets: [png("one")], sourceFileName: "one.png", caption: "First" };
  await createImage(input);
  const edited = await updateImage("file", { caption: "Second" });
  expect(await historyOf("file")).toHaveLength(1);
  expect(await createImage(input)).toEqual(edited);
});

test("an edit is always newer than the copy it changes, also when the clock went back", async () => {
  const { video, document } = await editedItems();
  const ahead = Date.now() + 60_000;
  for (const { id } of [video, document]) await getDb().items.update(id, { updatedAt: ahead });
  expect((await updateVideoDetails(video.id, { title: "Clip", noteContent: "Third", noteFormat: "plain" })).updatedAt).toBe(ahead + 1);
  expect((await updateDocument(document.id, { title: "a", noteContent: "Third" })).updatedAt).toBe(ahead + 1);
});

test("a write that fails leaves the list as it was", async () => {
  const { note } = await editedItems();
  const before = await row(note.id);
  await expect(getDb().transaction("rw", getDb().items, async () => {
    await updateNoteInPlace(note.id);
    throw new Error("Stop");
  })).rejects.toThrow("Stop");
  expect(await row(note.id)).toEqual(before);
});
const updateNoteInPlace = async (id: string) => getDb().items.put({ ...await row(id), content: "Third" } as Item);

describe("nothing but merging sees the list", () => {
  const expectHidden = (value: unknown, entries: readonly string[]) => {
    const text = JSON.stringify(value, (_key, part) => part instanceof Map ? [...part] : part);
    expect(text).not.toContain("earlierTexts");
    for (const entry of entries) expect(text).not.toContain(entry);
  };

  test("reads, saves, agents, packs and the agent journal", async () => {
    const { all, saved } = await editedItems();
    const entries = (await Promise.all(all.map(({ id }) => historyOf(id)))).flat();
    expect(entries).toHaveLength(6);
    const context = { appOrigin: "https://example.com", pairingId: "pairing", requestId: "read" };
    expectHidden([
      saved, await listItems(), await listNotes(), await Promise.all(all.map(({ id }) => getItem(id))),
      await runAgentTool("search_items", { query: "" }, context), await Promise.all(all.map(({ id }) => runAgentTool("get_item", { id, max_images: 0 }, context))),
    ], entries);
    const snapshot = await readContextPackSnapshot(all.map(({ id }) => id));
    expectHidden(snapshot.items, entries);
    expectHidden(contextPackFromSnapshot(snapshot, { name: "Pack", source: { kind: "library", description: "All" }, includeFiles: true }), entries);
    await submitAgentChange(pairing, "one", "move_to_trash", { item_ids: all.map(({ id }) => id) });
    expectHidden([await listTrashedItems(), await getDb().agentChanges.toArray(), await getDb().agentProposals.toArray()], entries);
  });

  test("search, analytics and the extension", async () => {
    const { all, link } = await editedItems();
    const entries = (await Promise.all(all.map(({ id }) => historyOf(id)))).flat();
    for (const item of await listItems()) {
      expect(matchesSearchQuery(item, "Second")).toBe(true);
      for (const query of ["earlierTexts", "First", ...entries]) expect(matchesSearchQuery(item, query), query).toBe(false);
    }
    expectHidden([
      await readLibrarySummary(), await listItemsCreatedAfter(0),
      await getExtensionOrganizationOptions(URL_ONE), await getCaptureCollections(link.id),
    ], entries);
  });

  test("an item's fingerprint for agents is the same with and without the list", async () => {
    const { all } = await editedItems();
    for (const { id } of all) {
      const stored = await row(id);
      expect(itemFingerprint(stored)).toBe(itemFingerprint(normalizeItem(stored)));
    }
  });

  test("a note reads as unchanged elsewhere when only its list grew, and Undo of a capture still works", async () => {
    const { note } = await editedItems();
    const before = await getItem(note.id);
    await getDb().items.put({ ...await row(note.id), earlierTexts: [versionEntry("Elsewhere")] } as WithTextHistory<Item>);
    expect(await historyOf(note.id)).toHaveLength(2);
    expect(JSON.stringify(await getItem(note.id))).toBe(JSON.stringify(before));
    await saveNoteWithImages(note.id, { content: "Third" }, [], { content: "Second" });

    const capture = await saveExtensionLink({ captureId: crypto.randomUUID(), url: "https://example.com/two", title: "", noteContent: "Note" } as Parameters<typeof saveExtensionLink>[0]);
    await getDb().items.put({ ...await row(capture.itemId), earlierTexts: [versionEntry("Elsewhere")] } as WithTextHistory<Item>);
    expect(await undoExtensionCapture((capture as { undoToken: string }).undoToken)).toBe(capture.itemId);
  });
});

describe("backups", () => {
  const readable = async () => new NodeBlob([new Uint8Array(await (await exportKeepallArchive()).arrayBuffer())]) as unknown as Blob;

  /** The archive with other lists of earlier texts. */
  async function withLists(archive: Blob, listOf: (item: Record<string, unknown>) => unknown): Promise<Blob> {
    const reader = new ZipReader(new BlobReader(archive));
    const writer = new ZipWriter(new Uint8ArrayWriter(), { level: 0 });
    for (const entry of await reader.getEntries()) {
      if (entry.directory) continue;
      if (entry.filename !== "manifest.json") { await writer.add(entry.filename, new Uint8ArrayReader(await entry.getData(new Uint8ArrayWriter()))); continue; }
      const manifest = JSON.parse(await entry.getData(new TextWriter())) as { items: Record<string, unknown>[] };
      manifest.items = manifest.items.map((item) => ({ ...item, earlierTexts: listOf(item) }));
      await writer.add("manifest.json", new TextReader(JSON.stringify(manifest)));
    }
    return new NodeBlob([new Uint8Array(await writer.close())]) as unknown as Blob;
  }

  test("a backup carries the list of every type, and both ways of importing keep it", async () => {
    const { all } = await editedItems();
    const lists = new Map(await Promise.all(all.map(async ({ id }) => [id, await historyOf(id)] as const)));
    const archive = await readable();
    await importKeepallArchiveReplace(archive);
    for (const [id, list] of lists) expect(await historyOf(id)).toEqual(list);
    await Promise.all(getDb().tables.map((table) => table.clear()));
    await importKeepallArchiveMerge(archive);
    for (const [id, list] of lists) expect(await historyOf(id)).toEqual(list);
  });

  // A JSON backup can't hold video or documents, so this library has neither.
  test("a JSON backup carries the lists", async () => {
    const note = await createNote({ content: "First" });
    const link = await createLink({ url: URL_ONE, noteContent: "First" });
    await updateNote(note.id, { content: "Second" });
    await updateLink(link.id, { url: URL_ONE, noteContent: "Second" });
    const { items } = await exportKeepallBackup();
    for (const { id } of [note, link]) expect(items.find((item) => item.id === id)).toMatchObject({ earlierTexts: [versionEntry("First")] });
  });

  test("a backup without lists restores and merges", async () => {
    const { all, document } = await editedItems();
    const archive = await withLists(await readable(), () => undefined);
    await validateKeepallArchive(archive);
    await importKeepallArchiveReplace(archive);
    for (const { id } of all) expect(await historyOf(id)).toEqual([]);
    expect(await importKeepallArchiveMerge(archive)).toMatchObject({ summary: { added: 0, updated: 0, unchanged: 5 } });
    expect(new TextDecoder().decode((await getDocumentOriginal(document.id))?.bytes)).toBe("Second file");
  });

  test.each([
    ["not a list", "text"], ["a number", 7], ["null", null], ["an object", { length: 3 }],
    ["wrong entries", [1, null, {}, ["x"], "short", "<script>alert", "x".repeat(1_000_000)]],
  ])("a damaged list is dropped and the backup still imports: %s", async (_name, list) => {
    const { all } = await editedItems();
    const archive = await withLists(await readable(), () => list);
    await validateKeepallArchive(archive);
    const prepared = await prepareBackupFile(new File([await archive.arrayBuffer()], "a.keepall.zip"));
    await prepared.merge();
    for (const { id } of all) expect(await historyOf(id)).toEqual(id === all[4].id ? [versionEntry("First"), fileEntry(await firstFile())] : [versionEntry("First")]);
    await prepared.replace();
    for (const { id } of all) expect("earlierTexts" in await row(id)).toBe(false);
  });

  test("a list that is far too long is cut to the limit", async () => {
    const { all } = await editedItems();
    const long = Array.from({ length: 5_000 }, (_, index) => versionEntry(`Text ${index}`));
    const archive = await withLists(await readable(), () => long);
    await importKeepallArchiveReplace(archive);
    for (const { id } of all) expect((await historyOf(id)).slice(-TEXT_HISTORY_LIMIT)).toEqual(long.slice(-TEXT_HISTORY_LIMIT));
  });
});
