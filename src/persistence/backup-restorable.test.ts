import { Blob as NodeBlob } from "node:buffer";
import { BlobReader, TextReader, TextWriter, Uint8ArrayWriter, ZipReader, ZipWriter } from "@zip.js/zip.js";
import { expect, test } from "vitest";
import type { Item } from "@/domain/item";
import { bytesToBase64 } from "@/domain/backup-encoding";
import { buildKeepallBackup } from "@/domain/backup";
import { hashAssetBytes } from "@/domain/asset";
import { buildImage } from "@/domain/image";
import { buildLink } from "@/domain/link";
import { buildNote } from "@/domain/note";
import { buildVideo } from "@/domain/video";
import { saveLinkArticle } from "./articles";
import { assetToBlob, getAsset } from "./assets";
import { exportKeepallArchive, importKeepallArchiveMerge, importKeepallArchiveReplace, prepareBackupFile, validateKeepallArchive } from "./backup-archive";
import { deleteKeepallDatabase, getDb } from "./db";
import { deleteItem, emptyTrash, permanentlyDeleteItem, removeImageAssetAtIndex, updateNote } from "./items";

const VIDEO_ID = "11111111-1111-4111-8111-111111111111";
const ORPHAN_VIDEO_ID = "22222222-2222-4222-8222-222222222222";
const GONE_ASSET_ID = "33333333-3333-4333-8333-333333333333";
const IMAGE_ID = "44444444-4444-4444-8444-444444444444";

const nodeBlob = (data: BlobPart[], type = "") => new NodeBlob(data as never, { type }) as unknown as Blob;
const videoRow = (id: string) => ({ id, mimeType: "video/mp4", byteLength: 3, createdAt: 1, blob: nodeBlob([new Uint8Array([1, 2, 3])], "video/mp4") });
const thumbnailRow = (assetId: string) => ({ assetId, blob: nodeBlob([new Uint8Array([4, 5])], "image/webp") });
const byId = (items: Item[]) => [...items].sort((left, right) => left.id.localeCompare(right.id));

type Manifest = Record<"items" | "tags" | "collections" | "assets" | "videos" | "thumbnails", Record<string, unknown>[]>;

async function readManifest(archive: Blob): Promise<{ manifest: Manifest; files: Map<string, Uint8Array> }> {
  const reader = new ZipReader(new BlobReader(archive));
  const files = new Map<string, Uint8Array>();
  let manifest: Manifest | undefined;
  for (const entry of await reader.getEntries()) {
    if (entry.directory) continue;
    if (entry.filename === "manifest.json") manifest = JSON.parse(await entry.getData(new TextWriter())) as Manifest;
    else files.set(entry.filename, await entry.getData(new Uint8ArrayWriter()));
  }
  await reader.close();
  return { manifest: manifest!, files };
}

/** An archive as an older Keepall wrote it, before exports were repaired. */
async function rewriteArchive(archive: Blob, change: (manifest: Manifest, files: Map<string, Uint8Array>) => void): Promise<Blob> {
  const { manifest, files } = await readManifest(archive);
  change(manifest, files);
  const writer = new ZipWriter(new Uint8ArrayWriter());
  await writer.add("manifest.json", new TextReader(JSON.stringify(manifest)));
  for (const [path, data] of files) await writer.add(path, new BlobReader(nodeBlob([data as Uint8Array<ArrayBuffer>])));
  return nodeBlob([new Uint8Array(await writer.close())]);
}

test("a library with 1,600 long saved articles exports a backup that restores", async () => {
  const text = "Saved article text. ".repeat(900);
  const links = Array.from({ length: 1600 }, (_, index) => {
    const url = `https://example.com/article-${index}`;
    return { ...buildLink({ url }, { id: `link-${String(index).padStart(4, "0")}`, now: 1 }),
      article: { title: `Article ${index}`, text: text.trim(), sourceUrl: url, capturedAt: 1, content: [{ tag: "p" as const, children: [{ text: text.trim() }] }] } };
  });
  await getDb().items.bulkAdd(links);

  const archive = await exportKeepallArchive(123);
  expect(await validateKeepallArchive(archive)).toMatchObject({ exportedAt: 123 });
  await deleteKeepallDatabase();
  await importKeepallArchiveReplace(archive);

  expect(byId(await getDb().items.toArray())).toEqual(links);
}, 120_000);

test("an export drops links to deleted tags and collections, and leaves the library alone", async () => {
  const db = getDb();
  await db.tags.add({ id: "tag", name: "Kept", createdAt: 1 });
  await db.collections.add({ id: "collection", name: "Kept", createdAt: 1, pinnedItemIds: [] });
  await db.videoAssets.add(videoRow(VIDEO_ID));
  const note = { ...buildNote({ content: "Filed" }, { id: "a-note", now: 1 }), tagIds: ["gone", "tag"], collectionIds: ["collection"] };
  const trashed = { ...buildNote({ content: "In Trash" }, { id: "b-trash", now: 1 }), tagIds: ["tag"], collectionIds: ["gone"], deletedAt: 5 };
  const video = { ...buildVideo({ assetId: VIDEO_ID, fileName: "clip.mp4" }, { id: "c-video", now: 1 }), tagIds: ["gone"], collectionIds: ["gone"] };
  await db.items.bulkAdd([note, trashed, video]);

  const archive = await exportKeepallArchive(123);
  expect(await db.items.toArray()).toEqual([note, trashed, video]);
  await validateKeepallArchive(archive);
  await deleteKeepallDatabase();
  await importKeepallArchiveReplace(archive);

  expect(byId(await getDb().items.toArray())).toEqual([
    { ...note, tagIds: ["tag"] }, { ...trashed, collectionIds: [] }, { ...video, tagIds: [], collectionIds: [] },
  ]);
});

test("an export leaves out videos no item uses and thumbnails without an original, but keeps a video in Trash", async () => {
  const db = getDb();
  await db.items.add({ ...buildVideo({ assetId: VIDEO_ID, fileName: "clip.mp4" }, { id: "video", now: 1 }), deletedAt: 5 });
  await db.videoAssets.bulkAdd([videoRow(VIDEO_ID), videoRow(ORPHAN_VIDEO_ID)]);
  await db.thumbnails.bulkAdd([thumbnailRow(VIDEO_ID), thumbnailRow(ORPHAN_VIDEO_ID), thumbnailRow(GONE_ASSET_ID)]);

  const archive = await exportKeepallArchive(123);
  await validateKeepallArchive(archive);
  expect([...(await readManifest(archive)).files.keys()].sort()).toEqual([`thumbnails/${VIDEO_ID}.bin`, `videos/${VIDEO_ID}.bin`]);
  expect(await db.videoAssets.count()).toBe(2);
  expect(await db.thumbnails.count()).toBe(3);
  await deleteKeepallDatabase();
  await importKeepallArchiveReplace(archive);

  expect(await getDb().items.toArray()).toMatchObject([{ id: "video", deletedAt: 5 }]);
  expect(await getDb().videoAssets.toCollection().primaryKeys()).toEqual([VIDEO_ID]);
  expect(await getDb().thumbnails.toCollection().primaryKeys()).toEqual([VIDEO_ID]);
});

test("an export whose item details exceed the limit fails instead of returning a file", async () => {
  const note = buildNote({ content: "é".repeat(600) });
  await getDb().items.add(note);

  // 600 characters are 1,200 bytes, so only a limit counted in bytes catches them.
  await expect(exportKeepallArchive(123, undefined, undefined, 1200)).rejects.toMatchObject({ code: "export-manifest-size" });
  expect(await getDb().items.toArray()).toEqual([note]);
  await validateKeepallArchive(await exportKeepallArchive(123, undefined, undefined, 5000));
});

/** What older exports could contain: links to deleted records, an unused video and a thumbnail without an original. */
async function oldBrokenArchive(): Promise<Blob> {
  const db = getDb();
  await db.tags.add({ id: "tag", name: "Kept", createdAt: 1 });
  await db.videoAssets.add(videoRow(VIDEO_ID));
  await db.items.bulkAdd([
    { ...buildNote({ content: "Filed" }, { id: "note", now: 1 }), tagIds: ["tag"] },
    buildVideo({ assetId: VIDEO_ID, fileName: "clip.mp4" }, { id: "video", now: 1 }),
  ]);
  const archive = await rewriteArchive(await exportKeepallArchive(123), (manifest, files) => {
    for (const item of manifest.items) {
      item.tagIds = [...item.tagIds as string[], "gone"];
      item.collectionIds = ["gone"];
    }
    manifest.videos.push({ ...manifest.videos[0], id: ORPHAN_VIDEO_ID, path: `videos/${ORPHAN_VIDEO_ID}.bin` });
    files.set(`videos/${ORPHAN_VIDEO_ID}.bin`, new Uint8Array([1, 2, 3]));
    for (const assetId of [ORPHAN_VIDEO_ID, GONE_ASSET_ID]) {
      manifest.thumbnails.push({ assetId, mimeType: "image/webp", byteLength: 2, path: `thumbnails/${assetId}.bin` });
      files.set(`thumbnails/${assetId}.bin`, new Uint8Array([4, 5]));
    }
  });
  await deleteKeepallDatabase();
  return archive;
}

test.each(["replace", "merge"] as const)("an older archive with links to deleted records restores with %s", async (mode) => {
  const archive = await oldBrokenArchive();

  await (mode === "replace" ? importKeepallArchiveReplace(archive) : importKeepallArchiveMerge(archive));

  const db = getDb();
  const [note, video] = byId(await db.items.toArray());
  const [tag] = await db.tags.toArray();
  expect(note).toMatchObject({ id: "note", content: "Filed", tagIds: [tag.id], collectionIds: [] });
  expect(video).toMatchObject({ id: "video", type: "video", tagIds: [], collectionIds: [] });
  expect(await db.videoAssets.toCollection().primaryKeys()).toEqual([(video as { assetId: string }).assetId]);
  expect(await db.thumbnails.count()).toBe(0);
});

test.each([
  ["a video item without its file", (manifest: Manifest) => { manifest.items.find((item) => item.type === "video")!.assetId = GONE_ASSET_ID; }, "archive-video-item"],
  ["a video item that reuses another item's id", (manifest: Manifest) => { manifest.items.find((item) => item.type === "video")!.id = "note"; }, "duplicate-id"],
  ["a listed file that is missing", (_manifest: Manifest, files: Map<string, Uint8Array>) => { files.delete(`videos/${ORPHAN_VIDEO_ID}.bin`); }, "archive-files-mismatch"],
] as const)("an archive with %s is still rejected and changes nothing", async (_name, damage, code) => {
  const archive = await rewriteArchive(await oldBrokenArchive(), damage);
  const current = buildNote({ content: "Current library" });
  await getDb().items.add(current);

  await expect(importKeepallArchiveReplace(archive)).rejects.toMatchObject({ code });
  expect(await getDb().items.toArray()).toEqual([current]);
});

const svg = new TextEncoder().encode("\uFEFF\n<svg xmlns='http://www.w3.org/2000/svg'><script>1</script></svg>");
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);

test.each([
  ["image/svg+xml", svg, "application/octet-stream"],
  ["text/html", svg, "application/octet-stream"],
  ["image/png", svg, "application/octet-stream"],
  ["image/bmp", png, "application/octet-stream"],
  ["IMAGE/PNG; charset=binary", png, "image/png"],
] as const)("an asset saved as %s restores as an image or as plain bytes", async (mimeType, bytes, expected) => {
  const image = buildImage({ assetId: IMAGE_ID }, { id: "image", now: 1 });
  const record = { id: IMAGE_ID, mimeType, byteLength: bytes.byteLength, contentHash: await hashAssetBytes(bytes), createdAt: 1 };
  const zip = await rewriteArchive(await exportKeepallArchive(123), (manifest, files) => {
    manifest.items.push(image as unknown as Record<string, unknown>);
    manifest.assets.push({ ...record, path: `assets/${IMAGE_ID}.bin` });
    files.set(`assets/${IMAGE_ID}.bin`, bytes);
  });
  const json = new File([JSON.stringify(buildKeepallBackup({ items: [image], tags: [], collections: [], assets: [{ ...record, dataBase64: bytesToBase64(bytes) }] }))], "old.json");

  for (const restore of [() => importKeepallArchiveReplace(zip), async () => (await prepareBackupFile(json)).replace()]) {
    await deleteKeepallDatabase();
    await restore();
    expect(await getDb().items.toArray()).toEqual([image]);
    const asset = (await getAsset(IMAGE_ID))!;
    expect(asset.mimeType).toBe(expected);
    expect(Array.from(asset.bytes)).toEqual(Array.from(bytes));
    expect(assetToBlob(asset).type).toBe(expected);
  }
});

const PNG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1]);
const assetRow = (id: string) => ({ id, mimeType: "image/png", byteLength: PNG.byteLength, bytes: PNG, contentHash: "", createdAt: 1 });
const articleUrl = "https://example.com/story";
const articleLink = (assetId?: string) => ({
  ...buildLink({ url: articleUrl, title: "Long read" }, { id: "link", now: 1 }),
  article: { title: "Story", text: "Text", sourceUrl: articleUrl, capturedAt: 1, content: [
    { tag: "p" as const, children: [{ text: "Text" }] },
    { tag: "img" as const, src: "https://example.com/a.png", ...(assetId ? { assetId } : {}), children: [] },
  ] },
});
const documentItem = {
  id: "document", type: "document" as const, format: "text" as const, title: "Lease", sourceFileName: "lease.txt",
  assetId: GONE_ASSET_ID, noteContent: "", tagIds: [], collectionIds: [], createdAt: 1, updatedAt: 1,
};

test.each<[string, Item, object]>([
  ["a note image", buildNote({ content: `Trip plan\n![Map](keepall-image:${GONE_ASSET_ID})` }, { id: "note", now: 1 }),
    { items: [{ title: { text: "Trip plan" }, inTrash: false }], fixes: ["note"], removal: "ifUnfixed" }],
  ["an article image", articleLink(GONE_ASSET_ID),
    { items: [{ title: { text: "Long read" }, inTrash: false }], fixes: ["article"], removal: "ifUnfixed" }],
  ["an image", buildImage({ assetId: GONE_ASSET_ID }, { id: "image", now: 1 }),
    { items: [{ title: { untitled: "image" }, inTrash: false }], fixes: ["image"], removal: "ifUnfixed" }],
  ["a video", buildVideo({ assetId: GONE_ASSET_ID, fileName: "clip.mp4" }, { id: "video", now: 1 }),
    { items: [{ title: { text: "clip" }, inTrash: false }], fixes: [], removal: "required" }],
  ["a document", documentItem,
    { items: [{ title: { text: "Lease" }, inTrash: false }], fixes: [], removal: "required" }],
  ["an image in Trash", { ...buildImage({ assetId: GONE_ASSET_ID }, { id: "image", now: 1 }), title: "Poster", deletedAt: 5 },
    { items: [{ title: { text: "Poster" }, inTrash: true }], fixes: [], removal: "fromTrash" }],
])("an export names the item when the original of %s is missing", async (_name, item, values) => {
  await getDb().items.bulkAdd([buildNote({ content: "Healthy" }, { id: "healthy", now: 1 }), item]);

  await expect(exportKeepallArchive(123)).rejects.toMatchObject({ code: "export-original-missing", values: { count: 1, ...values } });
  expect(await getDb().items.count()).toBe(2);
});

test("an export names three items with missing originals, counts all of them, and reads the ones outside Trash first", async () => {
  const missing = (id: string, title: string) => ({ ...documentItem, id, title, assetId: `gone-${id}` });
  await getDb().items.bulkAdd([
    { ...missing("a", "Trashed"), deletedAt: 5 }, missing("b", "Second"), missing("c", "Third"), missing("d", "Fourth"), missing("e", "Fifth"),
  ]);

  await expect(exportKeepallArchive(123)).rejects.toMatchObject({ code: "export-original-missing", values: {
    count: 5, removal: "required", items: [
      { title: { text: "Second" }, inTrash: false }, { title: { text: "Third" }, inTrash: false }, { title: { text: "Fourth" }, inTrash: false },
    ],
  } });
});

test("each fix the message names makes the library export again", async () => {
  const db = getDb();
  await db.assets.add(assetRow(IMAGE_ID));
  const failure = { code: "export-original-missing" };

  await db.items.add(buildNote({ content: `Trip plan\n![Map](keepall-image:${GONE_ASSET_ID})` }, { id: "note", now: 1 }));
  await expect(exportKeepallArchive(123)).rejects.toMatchObject(failure);
  await updateNote("note", { content: "Trip plan" });
  await validateKeepallArchive(await exportKeepallArchive(123));

  const gallery = { ...buildImage({ assetId: IMAGE_ID }, { id: "image", now: 1 }), assetIds: [IMAGE_ID, GONE_ASSET_ID] };
  await db.items.add(gallery);
  await expect(exportKeepallArchive(123)).rejects.toMatchObject(failure);
  await removeImageAssetAtIndex("image", 1);
  await validateKeepallArchive(await exportKeepallArchive(123));

  await db.items.add(articleLink(GONE_ASSET_ID));
  await expect(exportKeepallArchive(123)).rejects.toMatchObject(failure);
  await saveLinkArticle("link", articleUrl, articleLink().article);
  await validateKeepallArchive(await exportKeepallArchive(123));

  await db.items.add(documentItem);
  await deleteItem("document");
  await expect(exportKeepallArchive(123)).rejects.toMatchObject({ ...failure, values: { removal: "fromTrash" } });
  await permanentlyDeleteItem("document");
  await validateKeepallArchive(await exportKeepallArchive(123));

  await db.items.add({ ...documentItem, deletedAt: 5 });
  await emptyTrash(["document"]);
  await validateKeepallArchive(await exportKeepallArchive(123));
});

test("a compressed manifest over its limit is refused, and a stored one is read up to the full limit", async () => {
  await getDb().items.add(buildNote({ content: "Long text. ".repeat(500) }));
  const stored = await exportKeepallArchive(123);
  // rewriteArchive compresses every file; an export stores them.
  const compressed = await rewriteArchive(stored, () => {});
  const limits = { compressed: 1000, stored: 100_000 };

  await expect(validateKeepallArchive(stored, limits)).resolves.toMatchObject({ exportedAt: 123 });
  await expect(validateKeepallArchive(compressed, limits)).rejects.toMatchObject({ code: "archive-manifest-size" });
  await expect(validateKeepallArchive(stored, { ...limits, stored: 1000 })).rejects.toMatchObject({ code: "archive-manifest-size" });
  // Below the first limit a compressed manifest still reads, for a backup someone zipped again.
  await expect(validateKeepallArchive(compressed)).resolves.toMatchObject({ exportedAt: 123 });
});
