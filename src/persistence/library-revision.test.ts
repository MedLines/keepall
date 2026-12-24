import { Blob as NodeBlob } from "node:buffer";
import { expect, test, vi } from "vitest";
import { applyAgentProposal, listOpenProposals, submitAgentChange, undoAgentChange } from "./agent-changes";
import type { AgentPairing } from "./agent-pairings";
import { exportKeepallBackup, importKeepallBackupMerge, importKeepallBackupReplace } from "./backup";
import { importBookmarksHtmlMerge, undoBookmarksHtmlImport } from "./bookmarks-html-import";
import { createCollection, deleteCollections, pinItemInCollection, renameCollection, unpinItemInCollection } from "./collections";
import { getDb } from "./db";
import { saveExtensionLink } from "./extension-capture";
import { undoExtensionCapture } from "./extension-capture-undo";
import { moveCaptureToCollection, updateCaptureTag } from "./extension-collections";
import { importFiles } from "./file-import";
import {
  appendImageAssetsToItem, assignCollectionToItem, assignTagToItem, clearCollectionOnItem, createImage, createLink, createNote, deleteItem, emptyTrash,
  getLibraryRevision, loadLibrary, permanentlyDeleteItem, removeImageAssetAtIndex, replaceImageAssetAtIndex, restoreItems, saveLinkPreviewResult,
  saveNoteWithImages, setLinkPreviewPending, setLinkPreviewRetry, unassignTagFromItem, updateImage, updateLink,
} from "./items";
import { movePinnedCollectionBefore, pinCollection, unpinCollection } from "./library-preferences";
import { createTag, deleteTags } from "./tags";
import { applyUnsortedReviewAction, undoUnsortedReviewAction } from "./unsorted-review";

// The library skips its reload on focus when the revision is unchanged, so a write that shows in the library
// without changing the revision would leave old data on screen.

const image = (value: number) => ({ bytes: new Uint8Array([value, 2, 3]), mimeType: "image/png" });
const agent = (access: AgentPairing["access"]): AgentPairing => ({ id: `agent-${access}`, relayUrl: "http://localhost:8787", agentName: "Agent", pairKey: new Uint8Array(32), createdAt: 1, access });

/** Runs one write; it must change both what the library reads and the revision. */
async function changes<T>(name: string, write: () => Promise<T>): Promise<T> {
  const before = await loadLibrary();
  const result = await write();
  const after = await loadLibrary();
  expect.soft({ ...after, revision: "" }, `${name} changes the library`).not.toEqual({ ...before, revision: "" });
  expect.soft(after.revision, `${name} changes the revision`).not.toBe(before.revision);
  return result;
}

test("a new database has no revision until its first write", async () => {
  expect(await getLibraryRevision()).toBeUndefined();
  expect((await loadLibrary()).revision).toBeUndefined();
  const note = await createNote({ content: "First" });
  expect(await loadLibrary()).toMatchObject({ items: [note], revision: await getLibraryRevision() });
  expect(await getLibraryRevision()).toEqual(expect.any(String));
});

test("every edit in the app changes the revision", async () => {
  const note = await changes("new note", () => createNote({ content: "Text" }));
  await changes("note edit", () => saveNoteWithImages(note.id, { content: "Edited" }, [], { content: "Text" }));
  const link = await changes("new link", () => createLink({ url: "https://site.example" }));
  await changes("link edit", () => updateLink(link.id, { url: "https://site.example", title: "Named" }));
  const picture = await changes("new image", () => createImage({ assets: [image(1)] }));
  await changes("image edit", () => updateImage(picture.id, { title: "Named", caption: "", sourceUrl: "" }));
  await changes("added image", () => appendImageAssetsToItem(picture.id, [image(2)]));
  await changes("replaced image", () => replaceImageAssetAtIndex(picture.id, 1, image(3)));
  await changes("removed image", () => removeImageAssetAtIndex(picture.id, 1));

  await changes("preview pending", () => setLinkPreviewPending(link.id));
  await changes("preview result", () => saveLinkPreviewResult(link.id, { status: "ready", title: "Page", description: "", imageUrl: "" }));
  await changes("preview failure", () => saveLinkPreviewResult(link.id, { status: "failed", retry: "network" }));
  await changes("preview retry", () => setLinkPreviewRetry(link.id, "none"));

  const tag = await changes("new tag", () => createTag({ name: "Tag" }));
  await changes("tagged", () => assignTagToItem(note.id, tag.id));
  await changes("untagged", () => unassignTagFromItem(note.id, tag.id));
  await changes("tag deleted", () => deleteTags([tag.id]));

  const first = await changes("new collection", () => createCollection({ name: "First" }));
  const second = await createCollection({ name: "Second" });
  await changes("collection renamed", () => renameCollection(first.id, "Renamed"));
  await changes("filed", () => assignCollectionToItem(note.id, first.id));
  await changes("item pinned", () => pinItemInCollection(first.id, note.id));
  await changes("item unpinned", () => unpinItemInCollection(first.id, note.id));
  await changes("unfiled", () => clearCollectionOnItem(note.id));
  await changes("collection pinned", () => pinCollection(first.id));
  await pinCollection(second.id);
  await changes("pinned order", () => movePinnedCollectionBefore(second.id, first.id));
  await changes("collection unpinned", () => unpinCollection(second.id));
  const filed = await changes("review filed", () => applyUnsortedReviewAction(note.id, { kind: "file", collectionId: first.id }));
  await changes("review undone", () => undoUnsortedReviewAction(filed.undo!));
  await changes("collection deleted", () => deleteCollections([first.id]));

  await changes("trashed", () => deleteItem(note.id));
  await changes("trash undone", () => restoreItems([note.id]));
  await deleteItem(note.id);
  await changes("deleted for good", () => permanentlyDeleteItem(note.id));
  await deleteItem(link.id);
  await changes("Trash emptied", () => emptyTrash([link.id]));
});

test("imports, restores, extension saves and agent changes change the revision", async () => {
  const note = await createNote({ title: "Kept", content: "Text" });
  const backup = await exportKeepallBackup();
  await createNote({ content: "Added after the backup" });
  await changes("restore", () => importKeepallBackupReplace(backup));
  await deleteItem(note.id);
  await permanentlyDeleteItem(note.id);
  await changes("merge", () => importKeepallBackupMerge(backup));

  const bookmarks = await changes("bookmarks import", () => importBookmarksHtmlMerge(
    '<DL><DT><H3>Reading</H3><DL><DT><A HREF="https://bookmark.example" TAGS="later">Bookmark</A></DL></DL>', { collectionPolicy: "keep" }));
  await changes("bookmarks import undone", () => undoBookmarksHtmlImport(bookmarks));
  const file = Object.assign(new NodeBlob([new TextEncoder().encode("Text")]), { name: "file.txt" }) as unknown as File;
  await changes("file import", () => importFiles([file], { prepareVideo: vi.fn(async () => new Blob()) }));

  const saved = await changes("extension save", () => saveExtensionLink({ captureId: crypto.randomUUID(), url: "https://saved.example", title: "Saved" }));
  const collection = await createCollection({ name: "Captures" });
  await changes("extension filing", () => moveCaptureToCollection(saved.itemId, collection.id, []));
  await changes("extension tag", () => updateCaptureTag(saved.itemId, { tagName: "captured", assigned: true, expectedTagIds: [] }));
  const undoable = await saveExtensionLink({ captureId: crypto.randomUUID(), url: "https://undone.example", title: "Undone" });
  await changes("extension undo", () => undoExtensionCapture(undoable.undoToken!));

  await changes("agent change", () => submitAgentChange(agent("change"), "r1", "tag_items", { item_id: note.id, tags: "ideas" }));
  await submitAgentChange(agent("suggest"), "r2", "tag_items", { item_id: note.id, tags: "later" });
  const [proposal] = await listOpenProposals();
  const applied = await changes("agent suggestion applied", () => applyAgentProposal(proposal.id));
  await changes("agent change undone", () => undoAgentChange(applied.changeId!));
  expect(await getDb().items.count()).toBeGreaterThan(0);
});
