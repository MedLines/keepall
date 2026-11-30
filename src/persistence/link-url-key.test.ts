import Dexie, { type Table } from "dexie";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { buildLink, normalizeLinkUrl } from "@/domain/link";
import { buildNote } from "@/domain/note";
import type { Item } from "@/domain/item";
import { deleteKeepallDatabase, getDb, KEEPALL_DB_NAME } from "./db";
import { exportKeepallBackup, importKeepallBackupReplace } from "./backup";
import { readBackupSnapshot } from "./backup-snapshot";
import {
  createLink, createOrReuseLink, deleteItem, emptyTrash, findLinkByNormalizedUrl, permanentlyDeleteItem, restoreItem, updateLink,
} from "./items";
import { saveExtensionLink } from "./extension-capture";
import { saveExtensionSelection } from "./extension-selection";
import { BACKFILL_STATE_ID, backfillLinkUrlKeys, findActiveLinkByUrlKey, type LinkUrlKeyBackfillState } from "./link-url-key";

const captureId = () => crypto.randomUUID();
const V15_STORES = {
  items: "id, type, createdAt", tags: "id, name", collections: "id, name", assets: "id, contentHash", preferences: "id",
  thumbnails: "assetId", videoAssets: "id", backupSettings: "id", backupState: "id", documentAssets: "id, contentHash",
  previewLayouts: "assetId", agentPairings: "id", agentProposals: "id, pairingId, status",
  agentChanges: "id, pairingId, createdAt, requestId", agentFiles: "id, requestId",
};

beforeEach(async () => { await deleteKeepallDatabase(); });
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

/** A library saved by version 15 code, before `linkUrlKeys` existed. */
async function seedVersion15(rows: object[]) {
  const legacy = new Dexie(KEEPALL_DB_NAME);
  legacy.version(15).stores(V15_STORES);
  await legacy.table("items").bulkAdd(rows);
  legacy.close();
}

async function keyRows() {
  return Object.fromEntries((await getDb().linkUrlKeys.toArray()).filter((row) => row.id !== BACKFILL_STATE_ID).map((row) => [row.id, (row as { urlKey: string }).urlKey]));
}

async function backfillState() {
  return await getDb().linkUrlKeys.get(BACKFILL_STATE_ID) as LinkUrlKeyBackfillState | undefined;
}

/** The keys every link in `items` should have, malformed rows and non-links left out. */
async function expectedKeys() {
  const rows = await getDb().items.toArray() as Array<Item & { url?: unknown }>;
  return Object.fromEntries(rows.flatMap((row) => {
    const key = row.type === "link" && typeof row.url === "string" ? normalizeLinkUrl(row.url) : null;
    return key ? [[row.id, key]] : [];
  }));
}

async function expectKeysInSync() {
  expect(await keyRows()).toEqual(await expectedKeys());
}

test("upgrading a version 15 library creates the table without rewriting items or filling keys", async () => {
  const link = buildLink({ url: "https://www.Example.com/post/", title: "Saved before the update" });
  const note = buildNote({ content: "Not a link" });
  await seedVersion15([link, note]);
  const put = vi.spyOn(IDBObjectStore.prototype, "put");

  await getDb().open();

  expect(getDb().verno).toBe(16);
  expect(put).not.toHaveBeenCalled();
  expect(await getDb().items.get(link.id)).toEqual(link);
  expect(await getDb().items.get(note.id)).toEqual(note);
  expect(await keyRows()).toEqual({});
  expect(await backfillState()).toBeUndefined();
  // Before the backfill, the lookup still finds the link by scanning.
  expect((await findLinkByNormalizedUrl("example.com/post#top"))?.id).toBe(link.id);
});

test("a new database starts with a complete index", async () => {
  await getDb().open();
  expect(await backfillState()).toEqual({ id: BACKFILL_STATE_ID, complete: true });
});

test("the backfill fills every link in chunks, skips other rows and resumes after an interruption", async () => {
  const links = Array.from({ length: 7 }, (_, index) => buildLink({ url: `https://example.com/${index}/` }));
  const note = buildNote({ content: "Not a link" });
  const malformed = { ...buildLink({ url: "https://example.com/broken" }), url: undefined };
  await seedVersion15([...links, note, malformed]);
  const db = getDb();
  const revision = await db.open().then(() => db.backupState.get("library"));

  const stop = new AbortController();
  const bulkPut = db.linkUrlKeys.bulkPut.bind(db.linkUrlKeys);
  const chunks = vi.spyOn(db.linkUrlKeys, "bulkPut").mockImplementation((...args) => {
    stop.abort();
    return bulkPut(...args);
  });
  expect(await backfillLinkUrlKeys(db, { chunkSize: 3, signal: stop.signal })).toBe(false);
  chunks.mockRestore();
  const partial = await keyRows();
  expect(Object.keys(partial)).toHaveLength((await db.items.orderBy(":id").limit(3).toArray()).filter((row) => row.type === "link" && typeof (row as { url?: unknown }).url === "string").length);
  expect(await backfillState()).toMatchObject({ complete: false, after: (await db.items.orderBy(":id").limit(3).primaryKeys())[2] });

  const transaction = vi.spyOn(db, "transaction");
  expect(await backfillLinkUrlKeys(db, { chunkSize: 3 })).toBe(true);
  // Resumes after the first chunk: 9 items in chunks of 3 leave two more chunks, plus one to see the end.
  expect(transaction).toHaveBeenCalledTimes(3);
  expect(await keyRows()).toEqual(Object.fromEntries(links.map((link) => [link.id, normalizeLinkUrl(link.url)])));
  expect(await backfillState()).toMatchObject({ complete: true });
  // Derived data: filling it does not count as a library change that needs a new backup.
  expect(await db.backupState.get("library")).toEqual(revision);
});

test("edits, deletes and new saves during the backfill leave the keys in sync", async () => {
  const links = Array.from({ length: 60 }, (_, index) => buildLink({ url: `https://example.com/${index}/` }));
  await seedVersion15(links);
  const db = getDb();
  await db.open();

  // Small chunks so user writes land between them; each write runs in its own transaction, as in the app.
  const backfill = backfillLinkUrlKeys(db, { chunkSize: 5 });
  const writes: Promise<unknown>[] = [];
  for (let index = 0; index < 60; index += 6) {
    writes.push(updateLink(links[index].id, { url: `https://example.com/edited-${index}` }));
    writes.push(deleteItem(links[index + 1].id).then(() => permanentlyDeleteItem(links[index + 1].id)));
    writes.push(createLink({ url: `https://example.com/new-${index}` }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  await Promise.all(writes);
  expect(await backfill).toBe(true);

  await expectKeysInSync();
  // An edited link is found at its new URL only; a deleted link's key is gone, not brought back.
  expect((await findLinkByNormalizedUrl("https://example.com/edited-0"))?.id).toBe(links[0].id);
  expect(await findLinkByNormalizedUrl("https://example.com/0/")).toBeNull();
  expect(await findLinkByNormalizedUrl("https://example.com/1/")).toBeNull();
  expect(await findLinkByNormalizedUrl("https://example.com/new-54")).not.toBeNull();
});

test("the backfill starts by itself after the database opens", async () => {
  const link = buildLink({ url: "https://example.com/auto" });
  await seedVersion15([link]);
  await getDb().open();
  await vi.waitFor(async () => expect(await backfillState()).toMatchObject({ complete: true }), { timeout: 3000 });
  expect(await keyRows()).toEqual({ [link.id]: "https://example.com/auto" });
});

test("lookups scan until the backfill completes, then read the index, with the same first match", async () => {
  const older = buildLink({ url: "https://example.com/same" }, { id: "00000000-0000-4000-8000-000000000001" });
  const newer = buildLink({ url: "http://www.example.com/same/" }, { id: "00000000-0000-4000-8000-000000000002" });
  const trashed = { ...buildLink({ url: "https://example.com/same" }, { id: "00000000-0000-4000-8000-000000000000" }), deletedAt: 1 };
  await seedVersion15([newer, trashed, older]);
  const db = getDb();
  await db.open();
  const where = vi.spyOn(db.items, "where");

  expect((await findLinkByNormalizedUrl("example.com/same"))?.id).toBe(older.id);
  expect(where.mock.calls.map(([index]) => index)).toContain("type");

  await backfillLinkUrlKeys(db);
  where.mockClear();
  expect((await findLinkByNormalizedUrl("example.com/same"))?.id).toBe(older.id);
  expect(where.mock.calls.map(([index]) => index)).not.toContain("type");
  expect(await findLinkByNormalizedUrl("example.com/missing")).toBeNull();
});

test("captures find links saved before the update, before and after the backfill", async () => {
  const link = buildLink({ url: "https://example.com/capture" });
  await seedVersion15([link]);
  expect((await saveExtensionLink({ captureId: captureId(), url: "https://example.com/capture/", title: "Again" })).itemId).toBe(link.id);
  expect((await saveExtensionSelection({ captureId: captureId(), url: "https://example.com/capture", title: "Again", text: "Quote" })).itemId).toBe(link.id);
  await backfillLinkUrlKeys(getDb());
  expect((await saveExtensionLink({ captureId: captureId(), url: "https://example.com/capture#x", title: "Again" })).itemId).toBe(link.id);
  expect((await saveExtensionSelection({ captureId: captureId(), url: "https://example.com/capture", title: "Again", text: "More" })).itemId).toBe(link.id);
});

test("every write path to items keeps the keys in sync", async () => {
  // Raw rows, so the test can write what any code path might, including a link turned into a note.
  const db = getDb() as unknown as { items: Table<Record<string, unknown>, string> };
  const a = await createLink({ url: "https://example.com/a" });
  const b = buildLink({ url: "https://example.com/b" });
  const c = buildLink({ url: "https://example.com/c" });
  const note = buildNote({ content: "note" });
  await expectKeysInSync();

  await db.items.put(b);
  await db.items.bulkAdd([c, note]);
  await expectKeysInSync();
  await db.items.bulkPut([{ ...b, url: "https://example.com/b2" }, { ...note, content: "edited" }]);
  await expectKeysInSync();
  await db.items.update(a.id, { url: "https://example.com/a2" });
  await expectKeysInSync();
  await db.items.bulkUpdate([{ key: b.id, changes: { url: "https://example.com/b3" } }, { key: c.id, changes: { type: "note" } }]);
  await expectKeysInSync();
  await db.items.upsert(c.id, { type: "link", url: "https://example.com/c2" });
  const { id: _id, ...upserted } = buildLink({ url: "https://example.com/upserted" });
  await db.items.upsert("00000000-0000-4000-8000-0000000000ff", upserted);
  await expectKeysInSync();
  await db.items.where("type").equals("link").modify((row) => { if (row.type === "link") row.url = `${String(row.url)}/m`; });
  await expectKeysInSync();
  await expect(db.items.add({ ...b, url: "https://example.com/duplicate" })).rejects.toThrow();
  await expectKeysInSync();

  await updateLink(a.id, { url: "https://example.com/edited" });
  await expectKeysInSync();
  await updateLink(a.id, { url: "", noteContent: "Now a note" });
  await expectKeysInSync();

  await deleteItem(b.id);
  await restoreItem(b.id);
  await deleteItem(b.id);
  await expectKeysInSync();
  await permanentlyDeleteItem(b.id);
  await expectKeysInSync();
  await deleteItem(c.id);
  await emptyTrash([c.id]);
  await expectKeysInSync();
  await db.items.bulkDelete([note.id]);
  await db.items.delete("00000000-0000-4000-8000-0000000000ff");
  await expectKeysInSync();

  await createLink({ url: "https://example.com/x" });
  await createLink({ url: "https://example.com/y" });
  await db.items.where("createdAt").above(0).delete();
  await expectKeysInSync();
  await createLink({ url: "https://example.com/z" });
  await db.items.clear();
  expect(await keyRows()).toEqual({});
  expect(await backfillState()).toMatchObject({ complete: true });
});

test("equivalent URLs reuse the saved link; trashed links are ignored", async () => {
  const saved = await createLink({ url: "https://example.com/read/" });
  expect((await createOrReuseLink({ url: "http://www.EXAMPLE.com/read#intro" })).created).toBe(true);
  expect(await createOrReuseLink({ url: "www.example.com/read" })).toMatchObject({ created: false, link: { id: saved.id } });

  await deleteItem(saved.id);
  const after = await saveExtensionLink({ captureId: captureId(), url: "https://example.com/read", title: "Read" });
  expect(after).toMatchObject({ outcome: "created" });
  expect(after.itemId).not.toBe(saved.id);
  expect((await findActiveLinkByUrlKey(getDb(), "https://example.com/read"))?.id).toBe(after.itemId);
});

test("backups leave the keys out and a restore rebuilds them", async () => {
  const link = await createLink({ url: "https://example.com/backup" });
  const backup = await exportKeepallBackup();
  expect(JSON.stringify(backup)).not.toMatch(/linkUrlKeys|urlKey/);
  expect(JSON.stringify(Object.keys(await readBackupSnapshot()))).not.toContain("linkUrlKeys");

  await createLink({ url: "https://example.com/not-in-backup" });
  await importKeepallBackupReplace(JSON.parse(JSON.stringify(backup)));
  expect(await keyRows()).toEqual({ [link.id]: "https://example.com/backup" });
  expect((await saveExtensionLink({ captureId: captureId(), url: "https://example.com/backup/", title: "Again" })).itemId).toBe(link.id);
});
