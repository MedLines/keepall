import { cmp } from "dexie";
import { listCollections, resolveItemCollectionIds } from "./collections";
import { deleteUnreferencedDocuments, getDocumentRevision } from "./documents";
import { getLibraryPreferences } from "./library-preferences";
import { normalizeItem, type Item } from "@/domain/item";
import { itemText, mergeItemText, type ItemText } from "@/domain/item-text";
import type { RecordChange } from "@/domain/agent-changes";
import { articleAssetIds } from "@/domain/article";
import { addLinkScreenshot, linkScreenshotAssetIds, removeLinkScreenshot, setLinkCover } from "@/domain/link-screenshot";
import {
  appendImageAsset,
  assertLocalImageBytes,
  applyImageEdit,
  buildImageFromAssetIds,
  ImageValidationError,
  removeImageAssetAt,
  replaceImageAssetAt,
  type ImageItem,
} from "@/domain/image";
import {
  applyLinkEdit,
  applyLinkPreviewAssetId,
  applyLinkPreviewResult,
  applyLinkPreviewRetry,
  buildLink,
  isLinkToNoteEdit,
  linkToNote,
  markLinkPreviewPending,
  normalizeLinkUrl,
  type CreateLinkInput,
  type LinkItem,
  type LinkPreviewRetry,
} from "@/domain/link";
import {
  applyNoteEdit,
  buildNote,
  NoteConflictError,
  NoteImageMissingError,
  noteImageAssetIds,
  replaceNoteImageAssetIds,
  sameNoteText,
  type CreateNoteInput,
  type NoteItem,
  type NoteText,
} from "@/domain/note";
import { assignCollectionId } from "@/domain/collection";
import { assignTagId, removeTagId } from "@/domain/tag";
import { hashAssetBytes, sameContentHashMultiset } from "@/domain/asset";
import {
  ensureContentHash,
  findAssetByContentHash,
  getAsset,
  putAsset,
} from "./assets";
import { getDb } from "./db";
import { putActiveItem } from "./active-item";
import { imageThumbnail, putThumbnail } from "./thumbnails";
import { createTag, listTags, resolveItemTagIds } from "./tags";
import { abortable } from "@/lib/abortable";
import { cancellableWrite } from "./cancellable-write";
import { findActiveLinkByUrlKey } from "./link-url-key";

export async function createNote(input: CreateNoteInput, options?: { id?: string; now?: number }): Promise<NoteItem> {
  const note = buildNote(input, options);
  const db = getDb();
  await db.transaction("rw", db.items, db.assets, async () => {
    for (const assetId of noteImageAssetIds(note.content)) {
      if (!await db.assets.get(assetId)) throw new Error("Note image is missing");
    }
    await db.items.add(note);
  });
  return note;
}

export async function createLink(input: CreateLinkInput, options?: { id?: string; now?: number }): Promise<LinkItem> {
  const link = buildLink(input, options);
  await getDb().items.add(link);
  return link;
}

export async function findLinkByNormalizedUrl(
  url: string,
): Promise<LinkItem | null> {
  const normalized = normalizeLinkUrl(url);
  if (!normalized) {
    return null;
  }

  return findActiveLinkByUrlKey(getDb(), normalized);
}

/** Create a link, or return the existing row with the same normalized URL. */
export async function createOrReuseLink(
  input: CreateLinkInput,
): Promise<{ link: LinkItem; created: boolean }> {
  const existing = await findLinkByNormalizedUrl(input.url);
  if (existing) {
    return { link: existing, created: false };
  }
  const link = await createLink(input);
  return { link, created: true };
}

async function mutateItem(id: string, edit: (current: Item) => Item): Promise<Item> {
  const db = getDb();
  return db.transaction("rw", db.items, async () => {
    const row = await db.items.get(id);
    if (!row || row.deletedAt !== undefined) throw new Error("Item not found");
    const current = normalizeItem(row);
    const next = { ...edit(current), updatedAt: Math.max(Date.now(), current.updatedAt + 1) };
    await db.items.put(next);
    return next;
  });
}

export async function clearCollectionOnItem(itemId: string): Promise<Item> {
  return mutateItem(itemId, current => ({ ...current, collectionIds: [], updatedAt: Date.now() }));
}

export async function clearCollectionsOnItems(itemIds: string[]): Promise<string[]> {
  const ids = [...new Set(itemIds)];
  const db = getDb();
  return db.transaction("rw", db.items, async () => {
    const changedIds: string[] = [];
    const updatedAt = Date.now();
    for (const id of ids) {
      const row = await db.items.get(id);
      if (!row || row.deletedAt !== undefined) continue;
      const current = normalizeItem(row);
      if (current.collectionIds.length === 0) continue;
      await db.items.put({ ...current, collectionIds: [], updatedAt: Math.max(updatedAt, current.updatedAt + 1) });
      changedIds.push(id);
    }
    return changedIds;
  });
}

export async function setItemTagIds(
  itemId: string,
  tagIds: string[],
): Promise<Item> {
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const id of tagIds) {
    if (!id || seen.has(id)) {
      continue;
    }
    seen.add(id);
    unique.push(id);
  }

  return mutateItem(itemId, current => ({ ...current, tagIds: unique, updatedAt: Date.now() }));
}

/** Replace all tags on an item with the given names (create/reuse tag rows). */
export async function replaceItemTagsByNames(
  itemId: string,
  tagNames: string[],
): Promise<Item> {
  const ids: string[] = [];
  for (const name of tagNames) {
    const tag = await createTag({ name });
    ids.push(tag.id);
  }
  return setItemTagIds(itemId, ids);
}

export async function createImage(input: {
  id?: string;
  tagIds?: string[];
  assets: { bytes: Uint8Array; mimeType: string }[];
  sourceUrl?: string;
  caption?: string;
  captionFormat?: "plain" | "markdown";
  title?: string;
  sourceFileName?: string;
  collectionIds?: string[];
  collectionName?: string;
  tagNames?: readonly string[];
  signal?: AbortSignal;
}): Promise<ImageItem> {
  if (input.assets.length === 0) {
    throw new ImageValidationError("asset-required", "Image asset is required");
  }

  // Finish hashing before the transaction so async crypto cannot auto-commit it.
  const preparedAssets: {
    mimeType: string;
    bytes: Uint8Array;
    contentHash: string;
    thumbnail: Blob | null;
  }[] = [];
  for (const payload of input.assets) {
    input.signal?.throwIfAborted();
    const mime = assertLocalImageBytes(payload.bytes, payload.mimeType);
    const contentHash = await abortable(hashAssetBytes(payload.bytes), input.signal);
    preparedAssets.push({ mimeType: mime, bytes: payload.bytes, contentHash,
      thumbnail: await abortable(imageThumbnail(payload.bytes, mime), input.signal) });
  }

  const db = getDb();
  return cancellableWrite(db, [db.assets, db.items, db.thumbnails, db.collections, db.tags], input.signal, async () => {
    if (input.id) {
      const existing = await db.items.get(input.id);
      if (existing) {
        if (existing.type !== "image" || existing.deletedAt !== undefined || existing.sourceFileName !== input.sourceFileName || existing.assetIds.length !== preparedAssets.length) throw new Error("This file ID belongs to another item or an item in Trash.");
        const originals = await db.assets.bulkGet(existing.assetIds);
        if (originals.some((asset, index) => asset?.contentHash !== preparedAssets[index].contentHash)) throw new Error("This file ID belongs to different image content.");
        return normalizeItem(existing) as ImageItem;
      }
    }
    const collectionIds = await resolveItemCollectionIds(input.collectionIds, input.collectionName);
    for (const id of collectionIds) if (!await db.collections.get(id)) throw new Error("The selected collection no longer exists.");
    const tagIds = await resolveItemTagIds(input.tagIds, input.tagNames);
    for (const id of tagIds) if (!await db.tags.get(id)) throw new Error("The selected tag no longer exists.");
    const assetIds: string[] = [];
    for (const payload of preparedAssets) {
      const asset = await putAsset(payload);
      await putThumbnail(asset.id, payload.thumbnail);
      assetIds.push(asset.id);
    }

    const image = buildImageFromAssetIds({
      assetIds,
      sourceUrl: input.sourceUrl,
      caption: input.caption,
      captionFormat: input.captionFormat,
      title: input.title,
      sourceFileName: input.sourceFileName,
    }, { id: input.id });
    image.collectionIds = collectionIds;
    image.tagIds = tagIds;
    await db.items.add(image);
    return image;
  });
}

/**
 * Find an image item that is the same capture:
 * - one file → a single-asset image with the same bytes
 * - several files → an image whose assets are the same set of bytes
 */
export async function findImageByAssetPayloads(
  payloads: { bytes: Uint8Array; mimeType: string }[],
): Promise<ImageItem | null> {
  if (payloads.length === 0) {
    return null;
  }

  const hashes: string[] = [];
  for (const payload of payloads) {
    assertLocalImageBytes(payload.bytes, payload.mimeType);
    hashes.push(await hashAssetBytes(payload.bytes));
  }

  if (hashes.length === 1) {
    const asset = await findAssetByContentHash(hashes[0]!);
    if (asset) {
      const rows = await getDb().items.where("type").equals("image").toArray();
      for (const raw of rows) {
        const image = normalizeItem(raw);
        if (
          image.deletedAt === undefined && image.type === "image" &&
          image.assetIds.length === 1 &&
          image.assetIds[0] === asset.id
        ) {
          return image;
        }
      }
    }
    return null;
  }

  const rows = await getDb().items.where("type").equals("image").toArray();
  for (const raw of rows) {
    const image = normalizeItem(raw);
    if (image.deletedAt !== undefined || image.type !== "image") {
      continue;
    }

    if (image.assetIds.length !== hashes.length) {
      continue;
    }
    const imageHashes: string[] = [];
    let missing = false;
    for (const assetId of image.assetIds) {
      const asset = await getAsset(assetId);
      if (!asset) {
        missing = true;
        break;
      }
      const hashed = await ensureContentHash(asset);
      imageHashes.push(hashed.contentHash);
    }
    if (missing) {
      continue;
    }
    if (sameContentHashMultiset(hashes, imageHashes)) {
      return image;
    }
  }

  return null;
}

export async function createOrReuseImage(input: {
  assets: { bytes: Uint8Array; mimeType: string }[];
  sourceUrl?: string;
  caption?: string;
  captionFormat?: "plain" | "markdown";
  title?: string;
  sourceFileName?: string;
}): Promise<{ image: ImageItem; created: boolean }> {
  const existing = await findImageByAssetPayloads(input.assets);
  if (existing) {
    return { image: existing, created: false };
  }
  const image = await createImage(input);
  return { image, created: true };
}

/** One-pass map: content hash → image item id (single-asset images only). */
export async function buildSingleAssetImageHashIndex(): Promise<Map<string, string>> {
  const assetIdToImageId = new Map<string, string>();
  const rows = await getDb().items.where("type").equals("image").toArray();
  for (const raw of rows) {
    const image = normalizeItem(raw);
    if (image.deletedAt === undefined && image.type === "image" && image.assetIds.length === 1) {
      assetIdToImageId.set(image.assetIds[0]!, image.id);
    }
  }

  const index = new Map<string, string>();
  for (const [assetId, imageId] of assetIdToImageId) {
    const asset = await getAsset(assetId);
    if (!asset) {
      continue;
    }
    const hashed = await ensureContentHash(asset);
    if (hashed.contentHash) {
      index.set(hashed.contentHash, imageId);
    }
  }
  return index;
}

export async function listItems(): Promise<Item[]> {
  const items = await getDb().items.orderBy("createdAt").toArray();
  return items.filter((item) => item.deletedAt === undefined).reverse().map((item) => normalizeItem(item));
}

export async function getItem(id: string): Promise<Item | null> {
  const row = await getDb().items.get(id);
  return row && row.deletedAt === undefined ? normalizeItem(row) : null;
}

/** Move an item to Trash without changing its content, organization or media. */
export async function deleteItem(id: string): Promise<void> {
  const now = Date.now();
  await getDb().items.where("id").equals(id)
    .filter((item) => item.deletedAt === undefined)
    .modify(item => { item.deletedAt = now; item.updatedAt = Math.max(now, item.updatedAt + 1); });
}

export async function listTrashedItems(): Promise<Item[]> {
  const items = await getDb().items.filter((item) => item.deletedAt !== undefined).toArray();
  return items.map((item) => normalizeItem(item))
    .sort((a, b) => b.deletedAt! - a.deletedAt! || a.id.localeCompare(b.id));
}

/** Active items and Trash from one read of the table, each in the order listItems and listTrashedItems give. */
export async function listItemsWithTrash(): Promise<{ active: Item[]; trashed: Item[] }> {
  const rows = await getDb().items.toArray();
  const active = rows
    // listItems reads through the createdAt index, which leaves out rows without a usable time.
    .filter((item) => item.deletedAt === undefined && cmp(item.createdAt, item.createdAt) === 0)
    .sort((a, b) => cmp(b.createdAt, a.createdAt) || cmp(b.id, a.id));
  const trashed = rows
    .filter((item) => item.deletedAt !== undefined)
    .sort((a, b) => b.deletedAt! - a.deletedAt! || a.id.localeCompare(b.id));
  return { active: active.map((item) => normalizeItem(item)), trashed: trashed.map((item) => normalizeItem(item)) };
}

/** Changes with every write to a table the library shows; undefined in a database that has never recorded one. */
export async function getLibraryRevision(): Promise<string | undefined> {
  return (await getDb().backupState.get("library"))?.revision;
}

/** Everything the library shows, with the revision it was read at: one transaction, so the two always belong together. */
export async function loadLibrary() {
  const db = getDb();
  return db.transaction("r", [db.items, db.tags, db.collections, db.preferences, db.backupState], async () => {
    const [{ active, trashed }, tags, collections, preferences, documentRevision, revision] = await Promise.all([
      listItemsWithTrash(), listTags(), listCollections(), getLibraryPreferences(), getDocumentRevision(), getLibraryRevision(),
    ]);
    return { items: active, trashed, tags, collections, preferences, documentRevision, revision };
  });
}

export async function restoreItem(id: string): Promise<void> {
  await restoreItems([id]);
}

export async function restoreItems(ids: string[]): Promise<string[]> {
  if (!ids.length) return [];
  const requestedIds = [...new Set(ids)];
  const db = getDb();
  return db.transaction("rw", db.items, async () => {
    const rows = await db.items.bulkGet(requestedIds);
    const items = rows.filter((item): item is Item => item !== undefined && item.deletedAt !== undefined);
    const now = items.reduce((timestamp, item) => Math.max(timestamp, item.updatedAt + 1), Date.now());
    for (const item of items) {
      delete item.deletedAt;
      item.updatedAt = now;
    }
    await db.items.bulkPut(items);
    return items.map((item) => item.id);
  });
}

export async function permanentlyDeleteItem(id: string): Promise<void> {
  const db = getDb();
  await db.transaction("rw", [db.items, db.assets, db.thumbnails, db.videoAssets, db.documentAssets, db.collections, db.agentChanges], async () => {
    const existing = await db.items.get(id);
    if (!existing) return;
    if (existing.deletedAt === undefined) throw new Error("Move the item to Trash first");
    const item = normalizeItem(existing);
    const assetIds = [...itemAssetIds(item), ...await undoPictureIds((itemId) => itemId === id)];
    await db.items.delete(id);
    await db.collections.filter((collection) => collection.pinnedItemIds?.includes(id) ?? false)
      .modify((collection) => { collection.pinnedItemIds = collection.pinnedItemIds.filter((pinnedId) => pinnedId !== id); });
    if (item.type === "video") {
      await db.videoAssets.delete(item.assetId);
      await db.thumbnails.delete(item.assetId);
    }
    if (item.type === "document") await deleteUnreferencedDocuments([item.assetId]);
    await deleteUnreferencedAssets(assetIds);
  });
}

/** Delete only the confirmed ids that are still in Trash, as one transaction. */
export async function emptyTrash(ids: string[]): Promise<void> {
  const db = getDb();
  await db.transaction("rw", [db.items, db.assets, db.thumbnails, db.videoAssets, db.documentAssets, db.collections, db.agentChanges], async () => {
    const rows = await db.items.bulkGet([...new Set(ids)]);
    const items = rows.filter((item): item is Item => item !== undefined && item.deletedAt !== undefined);
    const deletedIds = new Set(items.map((item) => item.id));
    await db.items.bulkDelete([...deletedIds]);
    await db.collections.filter((collection) => collection.pinnedItemIds?.some((id) => deletedIds.has(id)) ?? false)
      .modify((collection) => { collection.pinnedItemIds = collection.pinnedItemIds.filter((id) => !deletedIds.has(id)); });
    const videoIds = items.filter((item) => item.type === "video").map((item) => item.assetId);
    await db.videoAssets.bulkDelete(videoIds);
    await db.thumbnails.bulkDelete(videoIds);
    await deleteUnreferencedDocuments(items.filter((item) => item.type === "document").map((item) => item.assetId));
    await deleteUnreferencedAssets([...items.flatMap((item) => itemAssetIds(normalizeItem(item))), ...await undoPictureIds((id) => deletedIds.has(id))]);
  });
}

export function itemAssetIds(item: Item): string[] {
  if (item.type === "image") return item.assetIds;
  if (item.type === "link") return [...(item.previewAssetId ? [item.previewAssetId] : []), ...articleAssetIds(item.article), ...linkScreenshotAssetIds(item)];
  if (item.type === "note") return noteImageAssetIds(item.content);
  return [];
}

/** The pictures an agent's change took out of notes. Undo puts the old text back, which needs them again. */
export function replacedPictureIds(records: readonly RecordChange[]): string[] {
  return records.flatMap((record) => {
    if (record.table !== "items") return [];
    const left = new Set(notePictureIds(record.after));
    return notePictureIds(record.before).filter((assetId) => !left.has(assetId));
  });
}

function notePictureIds(item: Item | null): string[] {
  return item?.type === "note" ? noteImageAssetIds(item.content) : [];
}

/** Every picture the notes of an agent's change showed, before it or after it. */
export function changedNotePictureIds(records: readonly RecordChange[]): string[] {
  return records.flatMap((record) => record.table === "items" ? [...notePictureIds(record.before), ...notePictureIds(record.after)] : []);
}

/** The pictures Undo of an agent's change would need for the items `isWanted` picks. */
async function undoPictureIds(isWanted: (itemId: string) => boolean): Promise<string[]> {
  const undoable = (await getDb().agentChanges.toArray()).filter((change) => change.undoneAt === undefined);
  return undoable.flatMap((change) => replacedPictureIds(change.records.filter((record) => isWanted(record.id))));
}

/**
 * Deletes the pictures among `assetIds` that no item shows and no agent change could put back. Inside a transaction,
 * the transaction must include `agentChanges`.
 */
export async function deleteUnreferencedAssets(assetIds: string[]): Promise<void> {
  if (!assetIds.length) return;
  const db = getDb();
  const items = await db.items.toArray();
  const used = new Set(items.flatMap((item) => itemAssetIds(normalizeItem(item))));
  const unshown = [...new Set(assetIds)].filter((assetId) => !used.has(assetId));
  if (!unshown.length) return;
  // Undo changes nothing for an item that was deleted permanently, so that item's pictures go with it.
  const itemIds = new Set(items.map((item) => item.id));
  const undoable = new Set(await undoPictureIds((id) => itemIds.has(id)));
  const unused = unshown.filter((assetId) => !undoable.has(assetId));
  await db.assets.bulkDelete(unused);
  await db.thumbnails.bulkDelete(unused);
}

async function deleteUnreferencedAsset(assetId: string): Promise<void> {
  await deleteUnreferencedAssets([assetId]);
}

export async function updateNote(
  id: string,
  input: { content: string; format?: "plain" | "markdown" },
): Promise<NoteItem> {
  return saveNoteWithImages(id, input, []);
}

/**
 * Replaces a note's whole text. Pass `expected`, the text the edit started from, so newer text saved in between
 * is never overwritten: the save then writes nothing and throws a NoteConflictError with the stored note.
 */
export async function saveNoteWithImages(
  id: string,
  input: { content: string; format?: "plain" | "markdown" },
  uploads: { id: string; bytes: Uint8Array; mimeType: string }[],
  expected?: NoteText,
): Promise<NoteItem> {
  // Web Crypto is asynchronous; finish hashing before entering Dexie's transaction.
  const prepared = await Promise.all(uploads.map(async (upload) => ({
    id: upload.id,
    bytes: upload.bytes,
    mimeType: assertLocalImageBytes(upload.bytes, upload.mimeType),
    contentHash: await hashAssetBytes(upload.bytes),
  })));
  const db = getDb();
  return db.transaction("rw", db.items, db.assets, db.thumbnails, db.agentChanges, async () => {
    const existing = await db.items.get(id);
    if (!existing || existing.deletedAt !== undefined || existing.type !== "note") throw new Error("Note not found");
    const previous = normalizeItem(existing);
    if (expected && !sameNoteText(previous, expected)) throw new NoteConflictError(previous);
    const wanted = new Set(noteImageAssetIds(input.content));
    const replacements = new Map<string, string>();
    for (const upload of prepared) {
      if (!wanted.has(upload.id)) continue;
      const asset = await putAsset(upload);
      replacements.set(upload.id, asset.id);
    }
    const content = replaceNoteImageAssetIds(input.content, replacements);
    for (const assetId of noteImageAssetIds(content)) {
      if (!await db.assets.get(assetId)) throw new NoteImageMissingError(assetId);
    }
    const next = { ...applyNoteEdit(previous, { ...input, content }), updatedAt: Math.max(Date.now(), previous.updatedAt + 1) };
    await putActiveItem(next);
    const nextAssetIds = new Set(noteImageAssetIds(next.content));
    await deleteUnreferencedAssets(noteImageAssetIds(previous.content)
      .filter((assetId) => !nextAssetIds.has(assetId)));
    return next;
  });
}

/** Read and apply only this operation's fields while holding the item write lock. */
async function mutateLink(
  id: string,
  edit: (current: LinkItem) => LinkItem,
  expectedUrl?: string,
): Promise<LinkItem> {
  const db = getDb();
  return db.transaction("rw", db.items, db.assets, db.thumbnails, db.agentChanges, async () => {
    const row = await db.items.get(id);
    if (!row || row.deletedAt !== undefined || row.type !== "link") throw new Error("Link not found");
    if (expectedUrl !== undefined && row.url !== expectedUrl) throw new LinkPreviewStaleError();
    const current = normalizeItem(row);
    const next = { ...edit(current), updatedAt: Math.max(Date.now(), current.updatedAt + 1) };
    await db.items.put(next);
    const kept = new Set(itemAssetIds(next));
    await deleteUnreferencedAssets(itemAssetIds(current).filter((assetId) => !kept.has(assetId)));
    return next;
  });
}

export class LinkPreviewStaleError extends Error {
  constructor() {
    super("The link changed while its preview was loading");
    this.name = "LinkPreviewStaleError";
  }
}

/**
 * Save link details. Clearing the URL saves the link as a note with the same id. Pass `base`, the text the edit started
 * from, so newer text saved in between is never overwritten: see `mergeItemText`.
 */
export async function updateLink(
  id: string,
  input: { url: string; title?: string; noteContent?: string; noteFormat?: "plain" | "markdown" },
  base?: ItemText,
): Promise<LinkItem | NoteItem> {
  const db = getDb();
  return db.transaction("rw", db.items, db.assets, db.thumbnails, db.agentChanges, async () => {
    const row = await db.items.get(id);
    if (!row || row.deletedAt !== undefined || row.type !== "link") throw new Error("Link not found");
    const current = normalizeItem(row);
    let edit = input;
    if (base) {
      const { title, url = "", notes } = mergeItemText(base, itemText({ type: "link", ...input }), itemText(current));
      edit = { title, url, noteContent: notes.content, noteFormat: notes.format };
    }
    const next = { ...(isLinkToNoteEdit(edit) ? linkToNote(current, edit) : applyLinkEdit(current, edit)), updatedAt: Math.max(Date.now(), current.updatedAt + 1) };
    await db.items.put(next);
    const kept = new Set(itemAssetIds(next));
    await deleteUnreferencedAssets(itemAssetIds(current).filter((assetId) => !kept.has(assetId)));
    return next;
  });
}

/** Save image details. `base` works as in `updateLink`. */
export async function updateImage(
  id: string,
  input: { title?: string; sourceUrl?: string; caption?: string; captionFormat?: "plain" | "markdown" },
  base?: ItemText,
): Promise<ImageItem> {
  const db = getDb();
  return db.transaction("rw", db.items, async () => {
    const row = await db.items.get(id);
    if (!row || row.deletedAt !== undefined || row.type !== "image") throw new Error("Image not found");
    const current = normalizeItem(row);
    let edit = input;
    if (base) {
      const { title, url = "", notes } = mergeItemText(base, itemText({ type: "image", ...input }), itemText(current));
      edit = { title, sourceUrl: url, caption: notes.content, captionFormat: notes.format };
    }
    const next = { ...applyImageEdit(current, edit), updatedAt: Math.max(Date.now(), current.updatedAt + 1) };
    await db.items.put(next);
    return next;
  });
}

export async function appendImageAssetToItem(
  id: string,
  input: { bytes: Uint8Array; mimeType: string },
): Promise<ImageItem> {
  return appendImageAssetsToItem(id, [input]);
}

export async function appendImageAssetsToItem(
  id: string,
  uploads: { bytes: Uint8Array; mimeType: string }[],
): Promise<ImageItem> {
  const prepared: {
    bytes: Uint8Array;
    mimeType: string;
    contentHash: string;
    thumbnail: Blob | null;
  }[] = [];
  for (const upload of uploads) {
    const mimeType = assertLocalImageBytes(upload.bytes, upload.mimeType);
    prepared.push({
      bytes: upload.bytes,
      mimeType,
      contentHash: await hashAssetBytes(upload.bytes),
      thumbnail: await imageThumbnail(upload.bytes, mimeType),
    });
  }

  const db = getDb();
  return db.transaction("rw", db.items, db.assets, db.thumbnails, async () => {
    const existing = await db.items.get(id);
    if (!existing || existing.deletedAt !== undefined || existing.type !== "image") {
      throw new Error("Image not found");
    }
    let next = normalizeItem(existing);
    if (next.type !== "image") throw new Error("Image not found");
    if (prepared.length === 0) return next;

    for (const upload of prepared) {
      const asset = await putAsset(upload);
      await putThumbnail(asset.id, upload.thumbnail);
      next = { ...appendImageAsset(next, asset.id), updatedAt: Math.max(Date.now(), next.updatedAt + 1) };
    }
    await putActiveItem(next);
    return next;
  });
}

export async function replaceImageAssetAtIndex(
  id: string,
  slideIndex: number,
  input: { bytes: Uint8Array; mimeType: string },
): Promise<ImageItem> {
  const db = getDb();
  const original = await db.items.get(id);
  if (!original || original.deletedAt !== undefined || original.type !== "image") throw new Error("Image not found");
  const expectedAssetId = normalizeItem(original).assetIds[slideIndex];
  if (!expectedAssetId) throw new Error("Image slide not found");
  const mimeType = assertLocalImageBytes(input.bytes, input.mimeType);
  const contentHash = await hashAssetBytes(input.bytes);
  const thumbnail = await imageThumbnail(input.bytes, mimeType);
  return db.transaction("rw", db.items, db.assets, db.thumbnails, db.agentChanges, async () => {
    const row = await db.items.get(id);
    if (!row || row.deletedAt !== undefined || row.type !== "image") throw new Error("Image not found");
    const current = normalizeItem(row);
    const previousAssetId = current.assetIds[slideIndex];
    if (!previousAssetId) throw new Error("Image slide not found");
    if (previousAssetId !== expectedAssetId) throw new Error("This image slide changed while its replacement was preparing");
    const asset = await putAsset({ mimeType, bytes: input.bytes, contentHash });
    await putThumbnail(asset.id, thumbnail);
    const next = { ...replaceImageAssetAt(current, slideIndex, asset.id), updatedAt: Math.max(Date.now(), current.updatedAt + 1) };
    await db.items.put(next);
    await deleteUnreferencedAsset(previousAssetId);
    return next;
  });
}

export async function removeImageAssetAtIndex(
  id: string,
  slideIndex: number,
): Promise<ImageItem> {
  const db = getDb();
  return db.transaction("rw", db.items, db.assets, db.thumbnails, db.agentChanges, async () => {
    const existing = await db.items.get(id);
    if (!existing || existing.deletedAt !== undefined || existing.type !== "image") {
      throw new Error("Image not found");
    }

    const current = normalizeItem(existing);
    const removedAssetId = current.assetIds[slideIndex];
    if (!removedAssetId) {
      throw new Error("Image slide not found");
    }

    const next = { ...removeImageAssetAt(current, slideIndex), updatedAt: Math.max(Date.now(), current.updatedAt + 1) };
    await putActiveItem(next);

    await deleteUnreferencedAsset(removedAssetId);

    return next;
  });
}

export async function setLinkPreviewPending(id: string, expectedUrl?: string): Promise<LinkItem> {
  return mutateLink(id, current => ({ ...markLinkPreviewPending(current), previewAssetId: null }), expectedUrl);
}

export async function saveLinkPreviewResult(
  id: string,
  result:
    | { status: "ready"; title: string; description: string; imageUrl: string }
    | { status: "failed"; retry?: LinkPreviewRetry },
  expectedUrl?: string,
): Promise<LinkItem> {
  return mutateLink(id, current => applyLinkPreviewResult(current, result), expectedUrl);
}

export async function setLinkPreviewRetry(
  id: string,
  previewRetry: LinkPreviewRetry | null,
  expectedUrl?: string,
): Promise<LinkItem> {
  return mutateLink(id, current => applyLinkPreviewRetry(current, previewRetry), expectedUrl);
}

export async function setLinkPreviewAssetId(
  id: string,
  previewAssetId: string | null,
  expectedUrl?: string,
): Promise<LinkItem> {
  return mutateLink(id, current => applyLinkPreviewAssetId(current, previewAssetId), expectedUrl);
}

/** Commit downloaded bytes and their reference together, only for the requested URL. */
export async function saveLinkPreviewImage(
  id: string,
  expectedUrl: string,
  input: { bytes: Uint8Array; mimeType: string },
): Promise<LinkItem> {
  const contentHash = await hashAssetBytes(input.bytes);
  const db = getDb();
  return db.transaction("rw", db.items, db.assets, db.thumbnails, db.agentChanges, async () => {
    const row = await db.items.get(id);
    if (!row || row.deletedAt !== undefined || row.type !== "link") throw new Error("Link not found");
    if (row.url !== expectedUrl) throw new LinkPreviewStaleError();
    const asset = await putAsset({ ...input, contentHash });
    return setLinkPreviewAssetId(id, asset.id, expectedUrl);
  });
}

/**
 * Store a page capture and append it to the link in one transaction. The link
 * must still exist outside Trash with the same normalized URL; identical bytes
 * are not appended twice.
 */
export async function addLinkScreenshotImage(
  id: string,
  expectedUrl: string,
  input: { bytes: Uint8Array; mimeType: string; width: number; height: number; capturedAt?: number },
): Promise<LinkItem> {
  const mimeType = assertLocalImageBytes(input.bytes, input.mimeType);
  const expectedKey = normalizeLinkUrl(expectedUrl);
  if (!expectedKey) throw new Error("Enter an http or https URL");
  const contentHash = await hashAssetBytes(input.bytes);
  const thumbnail = await imageThumbnail(input.bytes, mimeType);
  const db = getDb();
  return db.transaction("rw", db.items, db.assets, db.thumbnails, db.agentChanges, async () => {
    const row = await db.items.get(id);
    if (!row || row.deletedAt !== undefined || row.type !== "link") throw new Error("Link not found");
    if (normalizeLinkUrl(row.url) !== expectedKey) throw new LinkPreviewStaleError();
    const asset = await putAsset({ bytes: input.bytes, mimeType, contentHash });
    await putThumbnail(asset.id, thumbnail);
    const shot = { assetId: asset.id, capturedAt: input.capturedAt ?? Date.now(), width: input.width, height: input.height };
    const current = normalizeItem(row);
    if (linkScreenshotAssetIds(current).includes(asset.id)) return current;
    return mutateLink(id, (link) => addLinkScreenshot(link, shot));
  });
}

export async function removeLinkScreenshotImage(id: string, assetId: string): Promise<LinkItem> {
  return mutateLink(id, (link) => removeLinkScreenshot(link, assetId));
}

/** Pin the card cover to the preview or a screenshot; null restores automatic. */
export async function setLinkCoverImage(id: string, assetId: string | null): Promise<LinkItem> {
  return mutateLink(id, (link) => setLinkCover(link, assetId));
}

export async function assignTagToItem(itemId: string, tagId: string): Promise<Item> {
  const db = getDb();
  return db.transaction("rw", db.items, db.tags, async () => {
    if (!await db.tags.get(tagId)) throw new Error("Tag not found");
    return mutateItem(itemId, current => ({ ...current, tagIds: assignTagId(current.tagIds, tagId), updatedAt: Date.now() }));
  });
}

export async function unassignTagFromItem(itemId: string, tagId: string): Promise<Item> {
  return mutateItem(itemId, current => ({ ...current, tagIds: removeTagId(current.tagIds, tagId), updatedAt: Date.now() }));
}

export async function assignCollectionToItem(itemId: string, collectionId: string): Promise<Item> {
  const db = getDb();
  return db.transaction("rw", db.items, db.collections, async () => {
    if (!await db.collections.get(collectionId)) throw new Error("Collection not found");
    return mutateItem(itemId, current => {
      const now = Date.now();
      return {
        ...current,
        collectionAddedAt: current.collectionIds.includes(collectionId) ? current.collectionAddedAt ?? current.createdAt : now,
        collectionIds: assignCollectionId(current.collectionIds, collectionId),
        updatedAt: now,
      };
    });
  });
}

export async function listNotes(): Promise<NoteItem[]> {
  const notes = await getDb()
    .items.where("type")
    .equals("note")
    .sortBy("createdAt");

  return notes.filter((note) => note.deletedAt === undefined).reverse().map((note) => normalizeItem(note as NoteItem));
}
