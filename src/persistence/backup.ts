import {
  buildKeepallBackup,
  parseKeepallBackup,
  type KeepallBackup,
  summarizeBackupContents,
  type BackupCounts,
  type BackupImportProgress,
} from "@/domain/backup";
import { base64ToBytes, bytesToBase64 } from "@/domain/backup-encoding";
import { isIncomingNewer, unionIds } from "@/domain/backup-merge";
import { buildAsset, hashAssetBytes, type CreateAssetInput } from "@/domain/asset";
import { normalizeCollection } from "@/domain/collection";
import { normalizeItem, normalizeStoredItem, type Item } from "@/domain/item";
import { articleAssetIds, mapArticleImages, type SavedArticle } from "@/domain/article";
import type { DocumentAsset, DocumentItem } from "@/domain/document";
import { isUuid } from "@/domain/extension-file-capture";
import {
  DROPPED_LIST, gaveWay, historyAfterMerge, KEPT_LIST, lacksList, type TextForms, type WithTextHistory,
} from "@/domain/text-history";
import { mergeDocumentBackup, restoreOriginal } from "./document-backup";
import { deleteUnreferencedDocuments } from "./documents";
import type { VideoItem } from "@/domain/video";
import type { ImageItem } from "@/domain/image";
import type { LinkItem } from "@/domain/link";
import { coerceLinkPreviewFields, normalizeLinkUrl } from "@/domain/link";
import { coerceLinkScreenshotFields, linkScreenshotAssetIds, linkScreenshots, withoutLinkScreenshotFields, type LinkScreenshot } from "@/domain/link-screenshot";
import { deleteUnreferencedAssets, itemAssetIds } from "./items";
import { noteImageAssetIds, replaceNoteImageAssetIds, type NoteItem } from "@/domain/note";
import { alternateItemId, mergeArticle, mergeGallery, mergeImageAnalysis, mergeWrittenText, type WrittenText } from "@/domain/merge-content";
import { coerceAsset } from "./assets";
import { createCollection } from "./collections";
import { getDb, type Thumbnail, type VideoAsset } from "./db";
import { imageThumbnail, putThumbnail } from "./thumbnails";
import {
  getLibraryPreferences,
  putLibraryPreferences,
} from "./library-preferences";
import { createTag } from "./tags";
import { readBackupSnapshot } from "./backup-snapshot";
import { abortable } from "@/lib/abortable";
import { cancellableWrite } from "./cancellable-write";

export async function countCurrentLibrary(): Promise<BackupCounts> {
  const db = getDb();
  return db.transaction("r", [db.items, db.tags, db.collections, db.assets, db.videoAssets, db.documentAssets], async () => {
    const [items, tags, collections, assets, videos, documents] = await Promise.all([
      db.items.toArray(), db.tags.count(), db.collections.count(),
      db.assets.count(), db.videoAssets.count(), db.documentAssets.count(),
    ]);
    return summarizeBackupContents(items, tags, collections, assets, videos, documents);
  });
}

export async function exportKeepallBackup(
  exportedAt?: number,
): Promise<KeepallBackup> {
  const { items, tags, collections, assets, preferences } = await readBackupSnapshot();

  if (items.some((item) => (item.type === "video" || item.type === "document"))) {
    throw new Error("Use ZIP export for libraries containing video or documents");
  }

  const backupAssets = assets.map((asset) => ({
    id: asset.id,
    mimeType: asset.mimeType,
    byteLength: asset.byteLength,
    dataBase64: bytesToBase64(asset.bytes),
    contentHash: asset.contentHash || undefined,
    createdAt: asset.createdAt,
  }));

  return buildKeepallBackup({
    items,
    tags,
    collections,
    assets: backupAssets,
    exportedAt,
    preferences,
  });
}

export async function importKeepallBackupReplace(
  raw: unknown,
  binaryAssets?: Map<string, Uint8Array>,
): Promise<KeepallBackup> {
  return replaceValidatedBackup(parseKeepallBackup(raw), binaryAssets);
}

export async function replaceValidatedBackup(
  backup: KeepallBackup,
  binaryAssets?: Map<string, Uint8Array>,
  videos: VideoAsset[] = [],
  thumbnails: Thumbnail[] = [],
  documents: DocumentAsset[] = [],
  onProgress?: (progress: BackupImportProgress) => void,
  signal?: AbortSignal,
): Promise<KeepallBackup> {
  signal?.throwIfAborted();
  const db = getDb();

  const restoredAssets = backup.assets.map((record) =>
    buildAsset(
      {
        mimeType: record.mimeType,
        bytes: binaryAssets?.get(record.id) ?? base64ToBytes(record.dataBase64),
        contentHash: record.contentHash,
      },
      { id: record.id, now: record.createdAt },
    ),
  );

  const imageAssetIds = new Set(backup.items.flatMap((item) =>
    item.type === "image" ? item.assetIds : item.type === "link" ? linkScreenshotAssetIds(item) : []));
  const existingThumbnailIds = new Set(thumbnails.map((thumbnail) => thumbnail.assetId));
  const generatedThumbnails: Thumbnail[] = [];
  let preparedAssets = 0;
  onProgress?.({ phase: "preparing-media", completed: 0, total: restoredAssets.length });
  for (const asset of restoredAssets) {
    signal?.throwIfAborted();
    if (imageAssetIds.has(asset.id) && !existingThumbnailIds.has(asset.id)) {
      const blob = await abortable(imageThumbnail(asset.bytes, asset.mimeType), signal);
      if (blob) generatedThumbnails.push({ assetId: asset.id, blob });
    }
    onProgress?.({ phase: "preparing-media", completed: ++preparedAssets, total: restoredAssets.length });
  }

  onProgress?.({ phase: "saving-library" });
  await cancellableWrite(
    db,
    [db.items, db.tags, db.collections, db.assets, db.thumbnails, db.videoAssets, db.documentAssets, db.preferences, db.previewLayouts],
    signal,
    async () => {
      await Promise.all([
        db.items.clear(),
        db.tags.clear(),
        db.collections.clear(),
        db.assets.clear(),
        db.thumbnails.clear(),
        db.previewLayouts.clear(),
        db.videoAssets.clear(),
        db.documentAssets.clear(),
        db.preferences.clear(),
      ]);

      if (backup.tags.length > 0) {
        await db.tags.bulkAdd(backup.tags);
      }

      if (backup.collections.length > 0) {
        await db.collections.bulkAdd(backup.collections);
      }

      if (restoredAssets.length > 0) {
        await db.assets.bulkAdd(restoredAssets);
      }

      if (documents.length > 0) await db.documentAssets.bulkAdd(documents);
      if (videos.length > 0) {
        await db.videoAssets.bulkAdd(videos);
      }
      if (thumbnails.length + generatedThumbnails.length > 0) {
        await db.thumbnails.bulkAdd([...thumbnails, ...generatedThumbnails]);
      }

      onProgress?.({ phase: "restoring-items", completed: 0, total: backup.items.length });
      for (let offset = 0; offset < backup.items.length; offset += 100) {
        await db.items.bulkAdd(backup.items.slice(offset, offset + 100));
        onProgress?.({ phase: "restoring-items", completed: Math.min(offset + 100, backup.items.length), total: backup.items.length });
      }
      onProgress?.({ phase: "saving-library" });
      await db.preferences.put({
        id: "library",
        ...backup.preferences,
      });
    },
  );

  return backup;
}

export type KeepallMergeSummary = {
  added: number;
  updated: number;
  unchanged: number;
  addedLinkIds: string[];
};

type MergeMedia = { items: VideoItem[]; assets: VideoAsset[]; thumbnails: Thumbnail[] };
type MergeDocuments = { items: DocumentItem[]; assets: DocumentAsset[] };
type PreparedMergeAsset = { sourceId: string; input: CreateAssetInput; thumbnail: Blob | null };

/**
 * Merge a `.keepall` backup into the current library (no wipe).
 * Identity: the same id, then links by normalized URL and images by content hash.
 * Field conflicts: newer updatedAt wins. Tags: union. Collection: newer wins. Two items with different ids that hold
 * the same link or picture: something empty never replaces something set.
 * Text and document files: a version the other side already replaced gives way, whatever the dates say. When both sides
 * changed it, both versions stay (see merge-content.ts and text-history.ts).
 * What only one side holds stays: articles, gallery images, screenshots.
 */
export async function importKeepallBackupMerge(
  raw: unknown,
  binaryAssets?: Map<string, Uint8Array>,
  media?: MergeMedia,
  documents?: MergeDocuments,
  onProgress?: (progress: BackupImportProgress) => void,
  signal?: AbortSignal,
): Promise<{ backup: KeepallBackup; summary: KeepallMergeSummary }> {
  signal?.throwIfAborted();
  const backup = parseKeepallBackup(raw);
  const imageAssetIds = new Set(backup.items.filter((item) => item.type === "image").flatMap((item) => item.assetIds));
  const thumbnails = new Map(media?.thumbnails.map((thumbnail) => [thumbnail.assetId, thumbnail.blob]));
  const assets: PreparedMergeAsset[] = [];
  onProgress?.({ phase: "preparing-media", completed: 0, total: backup.assets.length });
  // Decode images before opening the write transaction; browser APIs can otherwise commit it early.
  for (const record of backup.assets) {
    signal?.throwIfAborted();
    const bytes = binaryAssets?.get(record.id) ?? base64ToBytes(record.dataBase64);
    assets.push({
      sourceId: record.id,
      input: { mimeType: record.mimeType, bytes, contentHash: record.contentHash || await abortable(hashAssetBytes(bytes), signal) },
      thumbnail: thumbnails.get(record.id) ?? (imageAssetIds.has(record.id) ? await abortable(imageThumbnail(bytes, record.mimeType), signal) : null),
    });
    onProgress?.({ phase: "preparing-media", completed: assets.length, total: backup.assets.length });
  }
  const oldAssetHashes = assets.length ? await hashOldAssets(signal) : new Map<string, string>();
  const db = getDb();
  onProgress?.({ phase: "saving-library" });
  return cancellableWrite(db,
    [db.items, db.tags, db.collections, db.assets, db.thumbnails, db.videoAssets, db.documentAssets, db.preferences, db.agentChanges],
    signal,
    async () => mergeValidatedBackup(backup, assets, oldAssetHashes, media, documents, onProgress),
  );
}

/** Each stored image's content hash by asset ID, read from the index alone, so no original is loaded. */
async function readAssetHashes(): Promise<Map<string, string>> {
  const hashes = new Map<string, string>();
  await getDb().assets.orderBy("contentHash").eachKey((hash, { primaryKey }) => {
    if (hash) hashes.set(primaryKey as string, hash as string);
  });
  return hashes;
}

/** Hashes for rows saved before content hashes. Run it before the write transaction, which can't wait for Web Crypto. */
async function hashOldAssets(signal?: AbortSignal): Promise<Map<string, string>> {
  const { assets } = getDb();
  const known = await readAssetHashes();
  const hashes = new Map<string, string>();
  for (const id of await assets.toCollection().primaryKeys()) {
    if (known.has(id)) continue;
    signal?.throwIfAborted();
    const row = await assets.get(id);
    if (row) hashes.set(id, await abortable(hashAssetBytes(coerceAsset(row).bytes), signal));
  }
  return hashes;
}

/** Items by ID and by a second key, such as a link's address. Of several with one key, the lowest ID answers. */
function indexItems<T extends Item>(keyOf: (item: T) => string | null) {
  const byId = new Map<string, T>();
  const idsByKey = new Map<string, Set<string>>();
  return {
    get: (id: string) => byId.get(id),
    find(key: string | null) {
      const [first] = [...(key && idsByKey.get(key)) || []].sort();
      return first === undefined ? undefined : byId.get(first);
    },
    put(item: T) {
      const previous = byId.get(item.id);
      const previousKey = previous && keyOf(previous);
      if (previousKey) idsByKey.get(previousKey)?.delete(item.id);
      byId.set(item.id, item);
      const key = keyOf(item);
      if (key) idsByKey.set(key, (idsByKey.get(key) ?? new Set()).add(item.id));
    },
  };
}

/**
 * The ID each incoming item has in this library. It keeps its own unless another type of item has it here: a link
 * whose address was cleared is a note with the same ID.
 */
function resolveIncomingIds(incoming: readonly Item[], local: readonly Item[]): Map<string, string> {
  const localTypes = new Map(local.map((item) => [item.id, item.type]));
  const localByAlternate = new Map(local.map((item) => [alternateItemId(item.id, item.type), item]));
  const incomingTypes = new Map(incoming.map((item) => [item.id, item.type]));
  return new Map(incoming.map(({ id, type }) => {
    const localType = localTypes.get(id);
    if (localType === type) return [id, id];
    if (localType === undefined) {
      const original = localByAlternate.get(id);
      return [id, original?.type === type && incomingTypes.get(original.id) !== type ? original.id : id];
    }
    let next = id;
    do next = alternateItemId(next, type);
    while (incomingTypes.has(next) || (localTypes.has(next) && localTypes.get(next) !== type));
    return [id, next];
  }));
}

/** The item with this note. Only for a text that differs from the item's own, so other rows keep their exact fields. */
function withNote<T extends LinkItem | VideoItem | DocumentItem>(item: T, note: WrittenText): T {
  const next = { ...item, noteContent: note.text ?? "" };
  if (note.format === "markdown") next.noteFormat = "markdown";
  else delete next.noteFormat;
  return next;
}

const noteOf = (item: LinkItem | VideoItem | DocumentItem): WrittenText => ({ text: item.noteContent, format: item.noteFormat });

const sameText = (a: WrittenText, b: WrittenText) =>
  (a.text ?? "") === (b.text ?? "") && (a.format === "markdown") === (b.format === "markdown");

const withHistory = <T extends Item>(item: T, history: readonly string[]): WithTextHistory<T> =>
  ({ ...item, ...(history.length ? { earlierTexts: [...history] } : {}) });

const sameHistory = (history: readonly string[], item: WithTextHistory<Item>) => history.join() === (item.earlierTexts ?? []).join();

/**
 * Whether the older copy is the item as it was created, from before there were lists of earlier texts. Copies that
 * share an ID and a creation date have one origin, so the newer one was edited from it.
 */
const isOriginal = (older: WithTextHistory<Item>, newer: Item) =>
  older.id === newer.id && older.createdAt === newer.createdAt && older.updatedAt === older.createdAt &&
  newer.updatedAt > older.updatedAt && !older.earlierTexts?.length;

/**
 * The newer copy once it holds something of the older one. Its dates must not say that nobody edited it, or the next
 * merge would take it for the original and drop what it gained. The list alone can't tell: a text that was only added
 * to records nothing, and the release before the lists drops them.
 */
const notOriginal = <T extends Item>(item: T): T =>
  item.updatedAt === item.createdAt ? { ...item, updatedAt: item.createdAt + 1 } : item;

/**
 * The text and file to keep from two copies of an item, and the list of earlier texts that goes with them: both
 * lists, plus what each side has that the result does not, so later merges see this item as what came after them.
 */
function mergeTexts<T extends Item>(
  local: WithTextHistory<T>,
  incoming: WithTextHistory<T>,
  textOf: (item: T) => WrittenText,
  forms: TextForms = {},
  files: { local?: string; incoming?: string } = {},
) {
  const written = (item: WithTextHistory<T>) =>
    ({ text: textOf(item).text ?? "", file: item === incoming ? files.incoming : files.local, earlierTexts: item.earlierTexts });
  const [newer, older]: WithTextHistory<T>[] = isIncomingNewer(local.updatedAt, incoming.updatedAt) ? [incoming, local] : [local, incoming];
  const [newerWritten, olderWritten] = [written(newer), written(older)];
  const olderIsOriginal = isOriginal(older, newer);
  // Its lists were dropped, so a text it holds may have been put back since the other side replaced it.
  const newerGaveWay = lacksList(newer) ? { versions: [], file: false } : gaveWay(newerWritten, olderWritten, forms);
  const olderGaveWay = gaveWay(olderWritten, newerWritten, forms);
  const text = mergeWrittenText(textOf(newer), textOf(older), {
    comparable: forms.comparable, olderIsOriginal, newerGaveWay: newerGaveWay.versions, olderGaveWay: olderGaveWay.versions,
  });
  const olderFileGaveWay = olderIsOriginal || olderGaveWay.file;
  const takeOlderFile = newerGaveWay.file && !olderFileGaveWay;
  const result = { text: text.text ?? "", file: takeOlderFile ? olderWritten.file : newerWritten.file };
  let history = historyAfterMerge(newerWritten, olderWritten, result, forms);
  if (!history.length) {
    const unchanged = result.text === newerWritten.text && !(newer === incoming && lacksList(newer));
    history = unchanged ? [...newerWritten.earlierTexts ?? []] : [...lacksList(newer) ? DROPPED_LIST : KEPT_LIST];
  }
  return { text, history, takeOlderFile, olderFileGaveWay };
}

/**
 * Merges documents through `mergeDocumentBackup`, where the newer copy wins, and keeps what that would drop: the
 * older copy's personal note joins the newer one, and a file edited on both sides keeps its other version as an item.
 * Returns how many items it added for those versions.
 */
async function mergeDocuments(
  documents: MergeDocuments,
  localItems: ReadonlyMap<string, Item>,
  remapTagIds: (ids: string[]) => string[],
  remapCollectionIds: (ids: string[]) => string[],
  itemIdMap: Map<string, string>,
  summary: KeepallMergeSummary,
  onItemProcessed: () => void,
): Promise<number> {
  const db = getDb();
  const hashDocuments = async () => {
    const hashes = new Map<string, string>();
    await db.documentAssets.orderBy("contentHash").eachKey((hash, { primaryKey }) => { hashes.set(primaryKey as string, hash as string); });
    return hashes;
  };
  const localHashes = await hashDocuments();
  const incomingAssets = new Map(documents.assets.map((asset) => [asset.id, asset]));
  const olderVersions: { item: DocumentItem; asset: DocumentAsset }[] = [];
  const items: DocumentItem[] = [];
  const assets = [...documents.assets];
  const replacedAssetIds: string[] = [];
  let updatedRows = 0;
  for (const incoming of documents.items) {
    const local = localItems.get(incoming.id);
    if (local?.type !== "document") {
      items.push(incoming);
      continue;
    }
    const useIncoming = isIncomingNewer(local.updatedAt, incoming.updatedAt);
    const [newer, older]: WithTextHistory<DocumentItem>[] = useIncoming ? [incoming, local] : [local, incoming];
    const localHash = localHashes.get(local.assetId);
    const incomingAsset = incomingAssets.get(incoming.assetId);
    const filesDiffer = incomingAsset && localHash !== incomingAsset.contentHash;
    // The file follows the same rule as a text: one the other side had and replaced gives way, whatever the dates say.
    const { text: note, history, takeOlderFile, olderFileGaveWay } = mergeTexts<DocumentItem>(local, incoming, noteOf, {}, {
      local: localHash, incoming: incomingAsset?.contentHash ?? localHash,
    });
    const noteChanged = !sameText(note, noteOf(newer));
    const merged = noteChanged ? withNote(newer, note) : newer;
    const next = withHistory(noteChanged || takeOlderFile ? notOriginal(merged) : merged, history);
    const localAsset = filesDiffer && useIncoming ? await db.documentAssets.get(local.assetId) : undefined;

    if (useIncoming) {
      if (takeOlderFile && localAsset) {
        const id = crypto.randomUUID();
        assets.push({ ...localAsset, id });
        next.assetId = id;
      }
      items.push(next);
    } else {
      items.push(incoming);
      if (takeOlderFile && incomingAsset) next.assetId = await restoreOriginal(incomingAsset);
      if (noteChanged || takeOlderFile) {
        updatedRows += 1;
        next.tagIds = unionIds(local.tagIds, remapTagIds(incoming.tagIds));
      }
      if (noteChanged || takeOlderFile || !sameHistory(history, local)) await db.items.put(next);
      if (takeOlderFile) replacedAssetIds.push(local.assetId);
    }
    const olderAsset = useIncoming ? localAsset : incomingAsset;
    if (filesDiffer && olderAsset && !olderFileGaveWay && !takeOlderFile) olderVersions.push({ item: older, asset: olderAsset });
  }

  await mergeDocumentBackup({ items, assets }, remapTagIds, remapCollectionIds, itemIdMap, summary, onItemProcessed);
  // Those local rows already held the merged content, so mergeDocumentBackup counted them as unchanged.
  summary.unchanged -= updatedRows;
  summary.updated += updatedRows;
  await deleteUnreferencedDocuments(replacedAssetIds);
  if (!olderVersions.length) return 0;

  const stored = new Map((await db.items.where("type").equals("document").toArray())
    .flatMap((item) => item.type === "document" ? [[item.id, item] as const] : []));
  const hashes = await hashDocuments();
  // A copy in Trash can be deleted for good any day, so it doesn't keep a version.
  const keptFiles = new Set([...stored.values()].flatMap((item) => item.deletedAt === undefined ? [hashes.get(item.assetId)] : []));
  let added = 0;
  for (const { item, asset } of olderVersions) {
    // The version's own ID is taken once a merge added it. In Trash means the user deleted it, so it stays there.
    const id = alternateItemId(item.id, asset.contentHash);
    if (keptFiles.has(asset.contentHash) || await db.items.get(id)) continue;
    keptFiles.add(asset.contentHash);
    const existing = await db.documentAssets.where("contentHash").equals(asset.contentHash).first();
    const assetId = existing?.id ?? crypto.randomUUID();
    if (!existing) await db.documentAssets.add({ ...asset, id: assetId });
    // The note, tags, collection and Trash state are the merged item's; only the file differs.
    const merged = stored.get(item.id)!;
    const version: DocumentItem = {
      ...normalizeItem(withNote(merged, {})), id, assetId, format: item.format, title: item.title, sourceFileName: item.sourceFileName,
      createdAt: item.createdAt, updatedAt: item.updatedAt,
    };
    await db.items.add(version);
    added += 1;
  }
  summary.added += added;
  return added;
}

async function mergeValidatedBackup(
  backup: KeepallBackup,
  assets: PreparedMergeAsset[],
  oldAssetHashes: ReadonlyMap<string, string>,
  media?: MergeMedia,
  documents?: MergeDocuments,
  onProgress?: (progress: BackupImportProgress) => void,
): Promise<{ backup: KeepallBackup; summary: KeepallMergeSummary }> {
  const db = getDb();

  const tagIdMap = new Map<string, string>();
  for (const tag of backup.tags) {
    const local = await createTag({ name: tag.name });
    tagIdMap.set(tag.id, local.id);
  }

  const collectionIdMap = new Map<string, string>();
  for (const collection of backup.collections) {
    const local = await createCollection({ name: collection.name });
    collectionIdMap.set(collection.id, local.id);
  }

  const localPreferences = await getLibraryPreferences();
  const importedPinnedCollectionIds = backup.preferences.pinnedCollectionIds
    .map((id) => collectionIdMap.get(id))
    .filter((id): id is string => Boolean(id));
  await putLibraryPreferences(
    unionIds(
      localPreferences.pinnedCollectionIds,
      importedPinnedCollectionIds,
    ),
  );

  // Images are compared by hash. The index is read once and kept up to date, so comparing never reads an original.
  const assetHashes = await readAssetHashes();
  const storedAssetIds = new Set(await db.assets.toCollection().primaryKeys());
  for (const id of storedAssetIds) {
    const hash = oldAssetHashes.get(id);
    if (hash && !assetHashes.has(id)) assetHashes.set(id, hash);
  }
  const assetIdsByHash = new Map<string, string>();
  for (const [id, hash] of assetHashes) if (!assetIdsByHash.has(hash)) assetIdsByHash.set(hash, id);
  const assetKey = (id: string) => assetHashes.get(id) ?? id;

  // An archive names every file by one ID, so a picture can't take one that a video or document has here.
  const takenIds = new Set([
    ...storedAssetIds, ...await db.videoAssets.toCollection().primaryKeys(), ...await db.documentAssets.toCollection().primaryKeys(),
  ]);
  // Originals this merge stores, and later those an item stops using. The unused ones are deleted at the end.
  const cleanupIds = new Set<string>();
  const assetIdMap = new Map<string, string>();
  for (const { sourceId, input, thumbnail } of assets) {
    const hash = input.contentHash!;
    let assetId = assetIdsByHash.get(hash);
    if (!assetId) {
      // Its own ID when that is free, so an item here that lost this original finds it again.
      const asset = buildAsset(input, isUuid(sourceId) && !takenIds.has(sourceId) ? { id: sourceId } : undefined);
      await db.assets.put(asset);
      assetId = asset.id;
      cleanupIds.add(assetId);
      assetHashes.set(assetId, hash);
      assetIdsByHash.set(hash, assetId);
    }
    assetIdMap.set(sourceId, assetId);
    if (thumbnail) await putThumbnail(assetId, thumbnail);
  }

  /** The backup's IDs for pictures that have another ID here. */
  const sourceAssetIds = new Map([...assetIdMap].flatMap(([sourceId, id]) => sourceId === id ? [] : [[id, sourceId] as const]));

  const remapTagIds = (ids: string[]) =>
    unionIds(ids.map((id) => tagIdMap.get(id)).filter((id): id is string => !!id));

  const remapCollectionIds = (ids: string[]) => {
    const remapped = ids
      .map((id) => collectionIdMap.get(id))
      .filter((id): id is string => !!id);
    return remapped.slice(0, 1);
  };

  const remapAssetId = (id: string | null): string | null => {
    if (!id) {
      return null;
    }
    return assetIdMap.get(id) ?? null;
  };
  const remapArticle = (article: SavedArticle): SavedArticle => ({
    ...article,
    content: mapArticleImages(article.content, image => ({ ...image, assetId: image.assetId ? remapAssetId(image.assetId) ?? undefined : undefined })),
  });

  const remapScreenshots = (link: LinkItem): LinkScreenshot[] =>
    linkScreenshots(link).flatMap((shot) => {
      const assetId = remapAssetId(shot.assetId);
      return assetId ? [{ ...shot, assetId }] : [];
    });
  const withScreenshots = (link: LinkItem, screenshots: LinkScreenshot[], coverAssetId: string | null): LinkItem => {
    return coerceLinkScreenshotFields({
      ...withoutLinkScreenshotFields(link),
      ...(screenshots.length ? { screenshots } : {}),
      ...(coverAssetId ? { coverAssetId } : {}),
    });
  };
  // Compared by contents: a library can hold the same bytes under two asset IDs.
  const unionScreenshots = (first: LinkScreenshot[], second: LinkScreenshot[]): LinkScreenshot[] => {
    const keys = new Set(first.map((shot) => assetKey(shot.assetId)));
    return [...first, ...second.filter((shot) => !keys.has(assetKey(shot.assetId)))];
  };

  const itemIdMap = new Map<string, string>();
  const summary: KeepallMergeSummary = {
    added: 0,
    updated: 0,
    unchanged: 0,
    addedLinkIds: [],
  };

  const localItems = new Map((await db.items.toArray()).map((row) => normalizeStoredItem(row)).map((item) => [item.id, item]));
  const notesById = new Map<string, NoteItem>();
  // Trashed copies stay separate: only the same ID matches them.
  const links = indexItems<LinkItem>((link) => link.deletedAt === undefined ? normalizeLinkUrl(link.url) : null);
  const filesKey = (assetIds: readonly string[]) =>
    assetIds.length && assetIds.every((id) => assetHashes.has(id)) ? assetIds.map(assetKey).sort().join() : null;
  const images = indexItems<ImageItem>((image) => image.deletedAt === undefined ? filesKey(image.assetIds) : null);
  for (const item of localItems.values()) {
    if (item.type === "note") notesById.set(item.id, item);
    else if (item.type === "link") links.put(item);
    else if (item.type === "image") images.put(item);
  }

  const incomingIds = resolveIncomingIds([...backup.items, ...media?.items ?? [], ...documents?.items ?? []], [...localItems.values()]);
  const localIdOf = (item: Item) => incomingIds.get(item.id)!;

  function mergeOrg(local: Item, incoming: Item): Pick<Item, "tagIds" | "collectionIds"> {
    const incomingTags = remapTagIds(incoming.tagIds);
    const tagIds = unionIds(local.tagIds, incomingTags);
    const useIncoming = isIncomingNewer(local.updatedAt, incoming.updatedAt);
    const collectionIds = useIncoming
      ? remapCollectionIds(incoming.collectionIds)
      : local.collectionIds;
    return { tagIds, collectionIds };
  }

  /**
   * What an older copy with another ID still adds. Two copies saved separately, and matched by their address or
   * files, know nothing of each other, so what the newer one lacks was never cleared. Copies that share an ID are one
   * item: an empty newer field is one the user cleared, and it stands.
   */
  function fieldsNewerLacks(local: Item, incoming: Item, org: Pick<Item, "collectionIds">): Partial<Pick<Item, "title" | "collectionIds" | "collectionAddedAt">> {
    if (local.id === localIdOf(incoming)) return {};
    const useIncoming = isIncomingNewer(local.updatedAt, incoming.updatedAt);
    const [newer, older] = useIncoming ? [incoming, local] : [local, incoming];
    const collectionIds = useIncoming ? local.collectionIds : remapCollectionIds(incoming.collectionIds);
    return {
      ...(!newer.title && older.title ? { title: older.title } : {}),
      ...(!org.collectionIds.length && collectionIds.length
        ? { collectionIds, collectionAddedAt: older.collectionAddedAt ?? older.createdAt } : {}),
    };
  }

  const totalItems = backup.items.length + (media?.items.length ?? 0) + (documents?.items.length ?? 0);
  // Items added to keep an older version have no backup item of their own, so progress leaves them out.
  let extraItems = 0;
  const reportItems = () => onProgress?.({ phase: "merging-items", completed: summary.added + summary.updated + summary.unchanged - extraItems, total: totalItems });
  reportItems();

  /** The unchanged local row with a longer list of earlier texts. Nobody sees that, so it doesn't count as an update. */
  function newHistoryOnly<T extends Item>(local: T, history: readonly string[], keep: (item: T) => void): T | undefined {
    if (sameHistory(history, local)) return;
    const next = withHistory(local, history);
    keep(next);
    return next;
  }

  // Each of these returns the row to write, or undefined when nothing changed. They never await: a long run of
  // awaits without a database request lets IndexedDB commit the transaction early.
  function mergeNote(incoming: NoteItem): NoteItem | undefined {
    const id = localIdOf(incoming);
    const local = notesById.get(id);
    const imported: NoteItem = { ...incoming, id, content: replaceNoteImageAssetIds(incoming.content, assetIdMap) };
    itemIdMap.set(incoming.id, id);
    if (!local) {
      const next: NoteItem = { ...imported, tagIds: remapTagIds(incoming.tagIds), collectionIds: remapCollectionIds(incoming.collectionIds) };
      notesById.set(id, next);
      summary.added += 1;
      return next;
    }

    const org = mergeOrg(local, incoming);
    const useIncoming = isIncomingNewer(local.updatedAt, incoming.updatedAt);
    const [newer, older] = useIncoming ? [imported, local] : [local, imported];
    const textOf = (note: NoteItem): WrittenText => ({ text: note.content, format: note.format });
    // The same picture can have two asset IDs, so texts are compared with its hash in place of the ID, and looked up
    // in the lists of earlier texts under both libraries' IDs.
    const { text, history } = mergeTexts(local, imported, textOf, {
      comparable: (content) => replaceNoteImageAssetIds(content, assetHashes),
      alias: (content) => replaceNoteImageAssetIds(content, sourceAssetIds),
    });
    const textChanged = !sameText(text, textOf(newer));
    if (!useIncoming && !textChanged && org.tagIds.length === local.tagIds.length) {
      summary.unchanged += 1;
      return newHistoryOnly(local, history, (note) => notesById.set(id, note));
    }
    const next = withHistory<NoteItem>({ ...(textChanged ? notOriginal(newer) : newer), ...org }, history);
    if (textChanged) {
      next.content = text.text ?? "";
      if (text.format === "markdown") next.format = "markdown";
      else delete next.format;
    }
    for (const assetId of noteImageAssetIds(local.content)) cleanupIds.add(assetId);
    notesById.set(id, next);
    summary.updated += 1;
    return next;
  }

  function mergeLink(incoming: LinkItem): LinkItem | undefined {
    const id = localIdOf(incoming);
    const urlKey = normalizeLinkUrl(incoming.url);
    const local = links.get(id) ?? (incoming.deletedAt === undefined ? links.find(urlKey) : undefined);
    const imported = withScreenshots({
      ...incoming,
      previewAssetId: remapAssetId(incoming.previewAssetId),
      ...(incoming.article ? { article: remapArticle(incoming.article) } : {}),
    }, remapScreenshots(incoming), remapAssetId(incoming.coverAssetId ?? null));

    if (!local) {
      const next: LinkItem = { ...imported, id, tagIds: remapTagIds(incoming.tagIds), collectionIds: remapCollectionIds(incoming.collectionIds) };
      links.put(next);
      itemIdMap.set(incoming.id, id);
      summary.added += 1;
      if (next.deletedAt === undefined) summary.addedLinkIds.push(id);
      return next;
    }

    itemIdMap.set(incoming.id, local.id);
    const org = mergeOrg(local, incoming);
    const useIncoming = isIncomingNewer(local.updatedAt, incoming.updatedAt);
    const [newer, older] = useIncoming ? [imported, local] : [local, imported];
    const samePage = normalizeLinkUrl(local.url) === urlKey;
    const { text: note, history } = mergeTexts<LinkItem>(local, imported, noteOf);
    const noteChanged = !sameText(note, noteOf(newer));
    // Editing an address drops what was captured of the old page, so the older copy adds only captures of the same page.
    const article = samePage ? mergeArticle(newer.article, older.article) : newer.article;
    // Fetching a preview again clears the stored image first, so a newer copy can lack the one the other side has.
    const keepOlderPreview = !newer.previewAssetId && Boolean(older.previewAssetId) && samePage;
    const newerScreenshots = linkScreenshots(newer);
    const screenshots = samePage ? unionScreenshots(newerScreenshots, linkScreenshots(older)) : newerScreenshots;
    const filled = fieldsNewerLacks(local, incoming, org);
    // The same picture can have another ID in the newer copy's screenshots.
    const olderCover = local.id !== id && !newer.coverAssetId && older.coverAssetId
      ? [...screenshots.map((shot) => shot.assetId), ...(newer.previewAssetId ? [newer.previewAssetId] : [])]
        .find((assetId) => assetKey(assetId) === assetKey(older.coverAssetId!))
      : undefined;
    const unchanged = !useIncoming && !noteChanged && !keepOlderPreview && !olderCover && !Object.keys(filled).length && article === local.article &&
      screenshots.length === newerScreenshots.length && org.tagIds.length === local.tagIds.length;
    if (unchanged) {
      summary.unchanged += 1;
      return newHistoryOnly(local, history, links.put);
    }

    const next = withScreenshots({
      ...withHistory(noteChanged ? notOriginal(withNote(newer, note)) : newer, history),
      ...org,
      ...filled,
      id: local.id,
      url: useIncoming && !samePage ? incoming.url : local.url,
      ...(article ? { article } : {}),
      ...(keepOlderPreview ? coerceLinkPreviewFields(older) : {}),
    }, screenshots, newer.coverAssetId ?? olderCover ?? null);
    for (const assetId of [local.previewAssetId, ...articleAssetIds(local.article), ...linkScreenshotAssetIds(local)]) if (assetId) cleanupIds.add(assetId);
    links.put(next);
    summary.updated += 1;
    return next;
  }

  function mergeImage(incoming: ImageItem): ImageItem | undefined {
    const id = localIdOf(incoming);
    const importedIds = incoming.assetIds.flatMap((assetId) => remapAssetId(assetId) ?? []);
    const local = images.get(id) ?? (incoming.deletedAt === undefined ? images.find(filesKey(importedIds)) : undefined);
    // Where both galleries hold a picture, the local asset ID stays.
    const localAssetIds = new Map([...local?.assetIds ?? []].reverse().map((assetId) => [assetKey(assetId), assetId]));
    const toLocalAsset = (assetId: string) => localAssetIds.get(assetKey(assetId)) ?? assetId;
    const importedAnalysis = incoming.analysis?.flatMap((entry) => {
      const assetId = remapAssetId(entry.assetId);
      return assetId ? [{ ...entry, assetId: toLocalAsset(assetId) }] : [];
    });
    const imported: ImageItem = { ...incoming, assetIds: importedIds.map(toLocalAsset) };
    delete imported.analysis;

    if (!local) {
      const analysis = mergeImageAnalysis(imported.assetIds, importedAnalysis, undefined, assetKey);
      const next: ImageItem = {
        ...imported, id, ...(analysis ? { analysis } : {}),
        tagIds: remapTagIds(incoming.tagIds), collectionIds: remapCollectionIds(incoming.collectionIds),
      };
      images.put(next);
      itemIdMap.set(incoming.id, id);
      summary.added += 1;
      return next;
    }

    itemIdMap.set(incoming.id, local.id);
    const org = mergeOrg(local, incoming);
    const useIncoming = isIncomingNewer(local.updatedAt, incoming.updatedAt);
    const [newer, older] = useIncoming ? [imported, local] : [local, imported];
    const captionOf = (image: ImageItem): WrittenText => ({ text: image.caption, format: image.captionFormat });
    const { text: caption, history } = mergeTexts(local, imported, captionOf);
    const captionChanged = !sameText(caption, captionOf(newer));
    const sourceUrl = newer.sourceUrl || older.sourceUrl;
    const assetIds = mergeGallery(newer.assetIds, older.assetIds, assetKey);
    const [newerAnalysis, olderAnalysis] = useIncoming ? [importedAnalysis, local.analysis] : [local.analysis, importedAnalysis];
    const analysis = mergeImageAnalysis(assetIds, newerAnalysis, olderAnalysis, assetKey);
    const analysisChanged = JSON.stringify(analysis) !== JSON.stringify(mergeImageAnalysis(local.assetIds, local.analysis, undefined, assetKey));
    const filled = fieldsNewerLacks(local, incoming, org);
    const unchanged = !useIncoming && !Object.keys(filled).length && !captionChanged && !analysisChanged && sourceUrl === local.sourceUrl &&
      assetIds.length === local.assetIds.length && org.tagIds.length === local.tagIds.length;
    if (unchanged) {
      summary.unchanged += 1;
      return newHistoryOnly(local, history, images.put);
    }

    const next = withHistory<ImageItem>({ ...(captionChanged ? notOriginal(newer) : newer), ...org, ...filled, id: local.id, sourceUrl, assetIds }, history);
    if (analysis) next.analysis = analysis;
    else delete next.analysis;
    if (captionChanged) {
      next.caption = caption.text ?? "";
      if (caption.format === "markdown") next.captionFormat = "markdown";
      else delete next.captionFormat;
    }
    for (const assetId of local.assetIds) cleanupIds.add(assetId);
    images.put(next);
    summary.updated += 1;
    return next;
  }

  // Items with the same ID go first. A link's address or an image's files can then only match what is left as it
  // will be after the merge, and the order of items in the backup does not change the result.
  const incomingItems = backup.items.map((item) => normalizeStoredItem(item));
  const hasLocalCopy = (item: Item) => localItems.get(localIdOf(item))?.type === item.type;
  for (const incoming of [...incomingItems.filter(hasLocalCopy), ...incomingItems.filter((item) => !hasLocalCopy(item))]) {
    reportItems();
    const next = incoming.type === "note" ? mergeNote(incoming)
      : incoming.type === "link" ? mergeLink(incoming)
        : incoming.type === "image" ? mergeImage(incoming) : undefined;
    if (next) await db.items.put(next);
  }

  if (media) {
    const videoAssetsById = new Map(media.assets.map((asset) => [asset.id, asset]));
    const thumbnailsById = new Map(media.thumbnails.map((thumbnail) => [thumbnail.assetId, thumbnail]));
    for (const incoming of media.items) {
      reportItems();
      const source = videoAssetsById.get(incoming.assetId);
      if (!source) throw new Error("Video asset is missing from archive");
      const id = localIdOf(incoming);
      itemIdMap.set(incoming.id, id);
      const local = localItems.get(id);
      if (local?.type === "video") {
        // The local title, collection, Trash state and file stay. Only a note or tags it lacks are added.
        const { text: note, history } = mergeTexts<VideoItem>(local, { ...incoming, id }, noteOf);
        const tagIds = unionIds(local.tagIds, remapTagIds(incoming.tagIds));
        if (sameText(note, noteOf(local)) && tagIds.length === local.tagIds.length) {
          summary.unchanged += 1;
          if (!sameHistory(history, local)) await db.items.put(withHistory(local, history));
          continue;
        }
        const newer = isIncomingNewer(local.updatedAt, incoming.updatedAt) ? incoming : local;
        const next = { ...withHistory(withNote(local, note), history), tagIds, updatedAt: newer.updatedAt };
        await db.items.put(sameText(note, noteOf(newer)) ? next : notOriginal(next));
        summary.updated += 1;
        continue;
      }
      const assetId = crypto.randomUUID();
      const next: VideoItem = {
        ...incoming, id, assetId,
        tagIds: remapTagIds(incoming.tagIds),
        collectionIds: remapCollectionIds(incoming.collectionIds),
      };
      await db.transaction("rw", db.items, db.videoAssets, db.thumbnails, async () => {
        await db.videoAssets.add({ ...source, id: assetId });
        const thumbnail = thumbnailsById.get(incoming.assetId);
        if (thumbnail) await db.thumbnails.add({ assetId, blob: thumbnail.blob });
        await db.items.add(next);
      });
      summary.added += 1;
    }
  }

  if (documents) {
    reportItems();
    const items = documents.items.map((item) => ({ ...item, id: localIdOf(item) }));
    extraItems = await mergeDocuments({ items, assets: documents.assets }, localItems, remapTagIds, remapCollectionIds, itemIdMap, summary, reportItems);
    for (const item of documents.items) itemIdMap.set(item.id, localIdOf(item));
  }

  reportItems();
  onProgress?.({ phase: "saving-library" });
  const itemsNow = (await db.items.toArray()).map((row) => normalizeItem(row));
  for (const backupCollection of backup.collections) {
    const localId = collectionIdMap.get(backupCollection.id);
    if (!localId) {
      continue;
    }
    const existing = await db.collections.get(localId);
    if (!existing) {
      continue;
    }
    const local = normalizeCollection(existing);
    const remappedPins = backupCollection.pinnedItemIds
      .map((id) => itemIdMap.get(id))
      .filter((id): id is string => !!id);
    const candidatePins = unionIds(local.pinnedItemIds, remappedPins);
    const inCollection = new Set(
      itemsNow
        .filter((item) => item.collectionIds[0] === localId)
        .map((item) => item.id),
    );
    const pinnedItemIds = candidatePins.filter((id) => inCollection.has(id));
    if (
      pinnedItemIds.length === local.pinnedItemIds.length &&
      pinnedItemIds.every((id, i) => id === local.pinnedItemIds[i])
    ) {
      continue;
    }
    await db.collections.put(
      normalizeCollection({
        ...local,
        pinnedItemIds,
      }),
    );
  }

  // Undo of an agent's change puts the old text back, which needs the pictures it had.
  for (const { records, undoneAt } of await db.agentChanges.toArray()) {
    if (undoneAt !== undefined) continue;
    for (const record of records) {
      if (record.table === "items" && record.before) for (const id of itemAssetIds(record.before)) cleanupIds.delete(id);
    }
  }
  await deleteUnreferencedAssets([...cleanupIds]);
  return { backup, summary };
}

export async function libraryHasLocalData(): Promise<boolean> {
  const db = getDb();
  const [itemCount, tagCount, collectionCount, assetCount, videoCount, documentCount] = await Promise.all([
    db.items.count(),
    db.tags.count(),
    db.collections.count(),
    db.assets.count(),
    db.videoAssets.count(),
    db.documentAssets.count(),
  ]);

  return itemCount + tagCount + collectionCount + assetCount + videoCount + documentCount > 0;
}
