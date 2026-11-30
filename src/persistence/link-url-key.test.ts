import Dexie from "dexie";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { buildLink } from "@/domain/link";
import { buildNote } from "@/domain/note";
import { deleteKeepallDatabase, getDb, KEEPALL_DB_NAME } from "./db";
import { exportKeepallBackup, importKeepallBackupReplace } from "./backup";
import { createLink, createOrReuseLink, deleteItem, findLinkByNormalizedUrl, getItem, updateLink } from "./items";
import { saveExtensionLink } from "./extension-capture";
import { findActiveLinkByUrlKey } from "./link-url-key";

const captureId = () => crypto.randomUUID();

beforeEach(async () => { await deleteKeepallDatabase(); });
afterEach(() => { vi.restoreAllMocks(); });

async function storedRow(id: string) {
  // A plain connection has no reading hook, so it shows what IndexedDB holds.
  await getDb().open();
  const raw = await new Dexie(KEEPALL_DB_NAME).open();
  try {
    return await raw.table("items").get(id) as Record<string, unknown>;
  } finally {
    raw.close();
  }
}

test("upgrading a version 15 library gives existing links the key and finds them", async () => {
  const legacy = new Dexie(KEEPALL_DB_NAME);
  legacy.version(15).stores({
    items: "id, type, createdAt", tags: "id, name", collections: "id, name", assets: "id, contentHash", preferences: "id",
    thumbnails: "assetId", videoAssets: "id", backupSettings: "id", backupState: "id", documentAssets: "id, contentHash",
    previewLayouts: "assetId", agentPairings: "id", agentProposals: "id, pairingId, status",
    agentChanges: "id, pairingId, createdAt, requestId", agentFiles: "id, requestId",
  });
  const link = buildLink({ url: "https://www.Example.com/post/", title: "Saved before the update" });
  const note = buildNote({ content: "Not a link" });
  // A malformed link row must not stop the upgrade, or the whole library fails to open.
  const malformed = { ...buildLink({ url: "https://example.com/broken" }), url: undefined };
  await legacy.table("items").bulkAdd([link, note, malformed]);
  legacy.close();

  expect(await getDb().items.where("urlKey").equals("https://example.com/post").primaryKeys()).toEqual([link.id]);
  expect((await storedRow(malformed.id)).urlKey).toBeUndefined();
  expect(await getDb().items.get(link.id)).toEqual(link);
  expect(await getDb().items.get(note.id)).toEqual(note);
  expect((await findLinkByNormalizedUrl("example.com/post#top"))?.id).toBe(link.id);
});

test("equivalent URLs reuse the saved link; trashed links are ignored", async () => {
  const saved = await createLink({ url: "https://example.com/read/" });
  expect((await createOrReuseLink({ url: "http://www.EXAMPLE.com/read#intro" })).created).toBe(true);
  expect(await createOrReuseLink({ url: "www.example.com/read" })).toMatchObject({ created: false, link: { id: saved.id } });

  await deleteItem(saved.id);
  const after = await saveExtensionLink({ captureId: captureId(), url: "https://example.com/read", title: "Read" });
  expect(after).toMatchObject({ outcome: "created" });
  expect(after.itemId).not.toBe(saved.id);
});

test("the key follows a link's URL when it is edited and never reaches items", async () => {
  const link = await createLink({ url: "https://example.com/old" });
  expect(await storedRow(link.id)).toMatchObject({ urlKey: "https://example.com/old" });

  await updateLink(link.id, { url: "https://example.com/new" });
  expect(await storedRow(link.id)).toMatchObject({ urlKey: "https://example.com/new" });
  expect(await findActiveLinkByUrlKey(getDb(), "https://example.com/old")).toBeNull();
  expect((await findActiveLinkByUrlKey(getDb(), "https://example.com/new"))?.id).toBe(link.id);
  expect(await getItem(link.id)).not.toHaveProperty("urlKey");

  // Clearing the URL turns the link into a note, which has no key.
  await updateLink(link.id, { url: "", noteContent: "Now a note" });
  expect(await storedRow(link.id)).not.toHaveProperty("urlKey");
});

test("backups leave the key out and restores rebuild it", async () => {
  const link = await createLink({ url: "https://example.com/backup" });
  const backup = await exportKeepallBackup();
  expect(JSON.stringify(backup.items)).not.toContain("urlKey");

  await deleteKeepallDatabase();
  await importKeepallBackupReplace(JSON.parse(JSON.stringify(backup)));
  expect(await storedRow(link.id)).toMatchObject({ urlKey: "https://example.com/backup" });
  expect((await saveExtensionLink({ captureId: captureId(), url: "https://example.com/backup/", title: "Again" })).itemId).toBe(link.id);
});

test("a capture looks the URL up through the index instead of reading every link", async () => {
  await createLink({ url: "https://example.com/a" });
  await createLink({ url: "https://example.com/b" });
  const where = vi.spyOn(getDb().items, "where");

  const result = await saveExtensionLink({ captureId: captureId(), url: "https://example.com/b", title: "B" });

  expect(result.outcome).not.toBe("created");
  expect(where.mock.calls.map(([index]) => index)).not.toContain("type");
});
