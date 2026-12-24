import { validateShortcuts, type KeyboardShortcuts } from "./keyboard-shortcuts";
import { articleAssetIds, parseSavedArticle } from "./article";
import { documentFormat, type DocumentFormat } from "./document";
import { inertAssetMime } from "./asset";
import { isHttpUrl } from "./classify";
import type { Collection } from "./collection";
import { coerceExclusiveCollectionIds } from "./collection";
import type { Item } from "./item";
import type { ImageItem } from "./image";
import { validateImageAnalysis } from "./image-analysis";
import { coerceImageFields } from "./image";
import type { LinkItem } from "./link";
import { coerceLinkPreviewFields } from "./link";
import { coerceLinkScreenshotFields, linkScreenshots } from "./link-screenshot";
import { noteImageAssetIds, type NoteItem } from "./note";
import type { Tag } from "./tag";
import { normalizePinnedCollectionIds } from "./library-preferences";
import { parseTextHistory, type WithTextHistory } from "./text-history";
import { BackupValidationError } from "./backup-validation";

export const KEEPALL_BACKUP_FORMAT = "keepall";
export const KEEPALL_BACKUP_VERSION = 7;

/** Asset row serialized for JSON backup (bytes as base64). */
export type BackupAssetRecord = {
  id: string;
  mimeType: string;
  byteLength: number;
  dataBase64: string;
  contentHash?: string;
  createdAt: number;
};

export type KeepallBackup = {
  format: typeof KEEPALL_BACKUP_FORMAT;
  version: number;
  exportedAt: number;
  items: Item[];
  tags: Tag[];
  collections: Collection[];
  assets: BackupAssetRecord[];
  preferences: {
    pinnedCollectionIds: string[];
    keyboardShortcuts?: KeyboardShortcuts;
  };
};

export type BackupImportProgress = Readonly<{
  phase: "preparing-media" | "merging-items" | "restoring-items" | "saving-library";
  completed?: number;
  total?: number;
}>;

export type BackupCounts = Readonly<{
  total: number;
  active: number;
  trash: number;
  links: number;
  notes: number;
  images: number;
  videos: number;
  documents: number;
  documentAssets: number;
  tags: number;
  collections: number;
  imageAssets: number;
  videoAssets: number;
}>;

/** Item types include active items and Trash; total is active plus Trash. */
export function summarizeBackupContents(
  items: readonly Pick<Item, "type" | "deletedAt">[],
  tags: number,
  collections: number,
  imageAssets: number,
  videoAssets: number,
  documentAssets = 0,
): BackupCounts {
  const counts = { total: items.length, active: 0, trash: 0, links: 0, notes: 0,
    images: 0, videos: 0, documents: 0, documentAssets, tags, collections, imageAssets, videoAssets };
  for (const item of items) {
    if (item.deletedAt === undefined) counts.active += 1;
    else counts.trash += 1;
    if (item.type === "link") counts.links += 1;
    else if (item.type === "note") counts.notes += 1;
    else if (item.type === "image") counts.images += 1;
    else if (item.type === "video") counts.videos += 1;
    else if (item.type === "document") counts.documents += 1;
  }
  return Object.freeze(counts);
}

export { BackupValidationError, type BackupValidationCode, type BackupValidationValues } from "./backup-validation";

export function buildKeepallBackup(input: {
  items: Item[];
  tags: Tag[];
  collections: Collection[];
  assets?: BackupAssetRecord[];
  preferences?: KeepallBackup["preferences"];
  exportedAt?: number;
}): KeepallBackup {
  return {
    format: KEEPALL_BACKUP_FORMAT,
    version: KEEPALL_BACKUP_VERSION,
    exportedAt: input.exportedAt ?? Date.now(),
    items: input.items,
    tags: input.tags,
    collections: input.collections,
    assets: input.assets ?? [],
    preferences: input.preferences ?? { pinnedCollectionIds: [] },
  };
}

export function parseKeepallBackup(raw: unknown, documentAssetIds: Set<string> = new Set()): KeepallBackup {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new BackupValidationError("not-object");
  }

  const candidate = raw as Record<string, unknown>;

  if (candidate.format !== KEEPALL_BACKUP_FORMAT) {
    throw new BackupValidationError("wrong-format");
  }

  if (![1, 2, 3, 4, 5, KEEPALL_BACKUP_VERSION].includes(candidate.version as number)) {
    throw new BackupValidationError("unsupported-version", { latest: KEEPALL_BACKUP_VERSION });
  }

  if (
    typeof candidate.exportedAt !== "number" ||
    !Number.isFinite(candidate.exportedAt)
  ) {
    throw new BackupValidationError("exported-at");
  }

  if (!Array.isArray(candidate.items)) {
    throw new BackupValidationError("items-array");
  }

  if (!Array.isArray(candidate.tags)) {
    throw new BackupValidationError("tags-array");
  }

  if (!Array.isArray(candidate.collections)) {
    throw new BackupValidationError("collections-array");
  }

  const rawAssets = candidate.assets;
  if (rawAssets !== undefined && !Array.isArray(rawAssets)) {
    throw new BackupValidationError("assets-array");
  }

  const tags = candidate.tags.map((tag, index) => parseTag(tag, index));
  const collections = candidate.collections.map((collection, index) =>
    parseCollection(collection, index),
  );
  const assets = (rawAssets ?? []).map((asset, index) =>
    parseAsset(asset, index),
  );
  assertUniqueIds(
    tags.map((tag) => tag.id),
    "tag",
  );
  assertUniqueIds(
    collections.map((collection) => collection.id),
    "collection",
  );
  assertUniqueIds(
    assets.map((asset) => asset.id),
    "asset",
  );

  const tagIds = new Set(tags.map((tag) => tag.id));
  const collectionIds = new Set(collections.map((collection) => collection.id));
  const preferences = parseBackupPreferences(
    candidate.version,
    candidate.preferences,
    collectionIds,
  );
  const assetIds = new Set(assets.map((asset) => asset.id));
  const items = candidate.items.map((item, index) =>
    parseItem(item, index, tagIds, collectionIds, assetIds, documentAssetIds),
  );
  assertUniqueIds(
    items.map((item) => item.id),
    "item",
  );

  return {
    format: KEEPALL_BACKUP_FORMAT,
    version: KEEPALL_BACKUP_VERSION,
    exportedAt: candidate.exportedAt,
    items,
    tags,
    collections,
    assets,
    preferences,
  };
}

function parseBackupPreferences(
  version: unknown,
  raw: unknown,
  collectionIds: Set<string>,
): KeepallBackup["preferences"] {
  if (version === 1) {
    return { pinnedCollectionIds: [] };
  }
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new BackupValidationError("preferences-object");
  }

  const ids = (raw as Record<string, unknown>).pinnedCollectionIds;
  if (!Array.isArray(ids)) {
    throw new BackupValidationError("pinned-array");
  }
  for (const [index, id] of ids.entries()) {
    if (typeof id !== "string" || !id) {
      throw new BackupValidationError("pinned-invalid", { index });
    }
    if (!collectionIds.has(id)) {
      throw new BackupValidationError("pinned-missing", { id });
    }
  }
  if (new Set(ids).size !== ids.length) {
    throw new BackupValidationError("pinned-duplicate");
  }

  const shortcuts = (raw as Record<string, unknown>).keyboardShortcuts;
  try {
    return { pinnedCollectionIds: normalizePinnedCollectionIds(ids), ...(shortcuts === undefined ? {} : { keyboardShortcuts: validateShortcuts(shortcuts) }) };
  } catch (error) {
    throw new BackupValidationError("invalid-shortcuts", {}, { cause: error });
  }
}

function assertUniqueIds(ids: string[], kind: "tag" | "collection" | "asset" | "item") {
  const seen = new Set<string>();

  for (const id of ids) {
    if (seen.has(id)) {
      throw new BackupValidationError("duplicate-id", { kind, id });
    }
    seen.add(id);
  }
}

function parseTag(raw: unknown, index: number): Tag {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new BackupValidationError("tag-object", { index });
  }

  const tag = raw as Record<string, unknown>;

  if (typeof tag.id !== "string" || !tag.id) {
    throw new BackupValidationError("tag-id", { index });
  }

  if (typeof tag.name !== "string" || !tag.name.trim()) {
    throw new BackupValidationError("tag-name", { index });
  }

  if (typeof tag.createdAt !== "number" || !Number.isFinite(tag.createdAt)) {
    throw new BackupValidationError("tag-created-at", { index });
  }

  return {
    id: tag.id,
    name: tag.name.trim().replace(/\s+/g, " "),
    createdAt: tag.createdAt,
  };
}

function parseCollection(raw: unknown, index: number): Collection {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new BackupValidationError("collection-object", { index });
  }

  const collection = raw as Record<string, unknown>;

  if (typeof collection.id !== "string" || !collection.id) {
    throw new BackupValidationError("collection-id", { index });
  }

  if (typeof collection.name !== "string" || !collection.name.trim()) {
    throw new BackupValidationError("collection-name", { index });
  }

  if (
    typeof collection.createdAt !== "number" ||
    !Number.isFinite(collection.createdAt)
  ) {
    throw new BackupValidationError("collection-created-at", { index });
  }

  return {
    id: collection.id,
    name: collection.name.trim().replace(/\s+/g, " "),
    createdAt: collection.createdAt,
    pinnedItemIds: parseStringIdArray(
      collection.pinnedItemIds,
      "pinnedItemIds",
      index,
    ),
  };
}

function parseStringIdArray(
  value: unknown,
  field: "tagIds" | "collectionIds" | "pinnedItemIds",
  index: number,
): string[] {
  // Missing field = same as Library normalize-on-read (pre-tags / pre-collections rows).
  if (value === undefined || value === null) {
    return [];
  }

  if (!Array.isArray(value)) {
    throw new BackupValidationError("id-list-array", { index, field });
  }

  return value.map((entry, entryIndex) => {
    if (typeof entry !== "string" || !entry) {
      throw new BackupValidationError("id-list-entry", { index, field, entryIndex });
    }
    return entry;
  });
}

function parseAsset(raw: unknown, index: number): BackupAssetRecord {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new BackupValidationError("asset-object", { index });
  }

  const asset = raw as Record<string, unknown>;

  if (typeof asset.id !== "string" || !asset.id) {
    throw new BackupValidationError("asset-id", { index });
  }

  if (typeof asset.mimeType !== "string" || !asset.mimeType.trim()) {
    throw new BackupValidationError("asset-mime-type", { index });
  }

  if (
    typeof asset.byteLength !== "number" ||
    !Number.isFinite(asset.byteLength) ||
    asset.byteLength < 0
  ) {
    throw new BackupValidationError("asset-byte-length", { index });
  }

  if (typeof asset.dataBase64 !== "string" || !asset.dataBase64) {
    throw new BackupValidationError("asset-data", { index });
  }

  if (
    typeof asset.createdAt !== "number" ||
    !Number.isFinite(asset.createdAt)
  ) {
    throw new BackupValidationError("asset-created-at", { index });
  }

  return {
    id: asset.id,
    mimeType: inertAssetMime(asset.mimeType),
    byteLength: asset.byteLength,
    dataBase64: asset.dataBase64,
    contentHash:
      typeof asset.contentHash === "string" ? asset.contentHash : undefined,
    createdAt: asset.createdAt,
  };
}

function parseItem(
  raw: unknown,
  index: number,
  tagIds: Set<string>,
  collectionIds: Set<string>,
  assetIds: Set<string>,
  documentAssetIds: Set<string>,
): WithTextHistory<Item> {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new BackupValidationError("item-object", { index });
  }

  const item = raw as Record<string, unknown>;

  if (typeof item.id !== "string" || !item.id) {
    throw new BackupValidationError("item-id", { index });
  }

  if (
    typeof item.createdAt !== "number" ||
    !Number.isFinite(item.createdAt) ||
    typeof item.updatedAt !== "number" ||
    !Number.isFinite(item.updatedAt)
  ) {
    throw new BackupValidationError("item-timestamps", { index });
  }

  if (item.collectionAddedAt !== undefined && (typeof item.collectionAddedAt !== "number" || !Number.isFinite(item.collectionAddedAt))) {
    throw new BackupValidationError("item-collection-added-at", { index });
  }
  const membership = item.collectionAddedAt === undefined ? {} : { collectionAddedAt: item.collectionAddedAt as number };
  const trash = parseTrashFields(item.deletedAt);
  const history = parseTextHistory(item.earlierTexts);

  if (typeof item.title !== "string") {
    throw new BackupValidationError("item-title", { index });
  }

  // Older exports could name deleted tags and collections. Losing that link must not block the restore.
  const itemTagIds = parseStringIdArray(item.tagIds, "tagIds", index).filter((id) => tagIds.has(id));
  const itemCollectionIds = coerceExclusiveCollectionIds(
    parseStringIdArray(item.collectionIds, "collectionIds", index),
  ).filter((id) => collectionIds.has(id));

  if (item.type === "note") {
    if (typeof item.content !== "string" || !item.content.trim()) {
      throw new BackupValidationError("note-content", { index });
    }
    if (item.format !== undefined && item.format !== "markdown") {
      throw new BackupValidationError("note-format", { index });
    }
    for (const assetId of noteImageAssetIds(item.content)) {
      if (!assetIds.has(assetId)) {
        throw new BackupValidationError("note-missing-image", { index, id: assetId });
      }
    }

    const note: WithTextHistory<NoteItem> = {
      id: item.id,
      type: "note",
      title: item.title,
      content: item.content,
      ...(item.format === "markdown" ? { format: "markdown" } : {}),
      tagIds: itemTagIds,
      collectionIds: itemCollectionIds,
      ...membership,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      ...trash,
      ...history,
    };
    return note;
  }

  if (item.type === "link") {
    if (typeof item.url !== "string" || !isHttpUrl(item.url)) {
      throw new BackupValidationError("link-url", { index });
    }
    if (item.noteContent !== undefined && typeof item.noteContent !== "string") {
      throw new BackupValidationError("link-note", { index });
    }
    if (item.noteFormat !== undefined && item.noteFormat !== "markdown") {
      throw new BackupValidationError("link-note-format", { index });
    }

    let article;
    try { article = item.article === undefined ? undefined : parseSavedArticle(item.article); }
    catch { throw new BackupValidationError("link-article", { index }); }
    if (articleAssetIds(article).some(id => !assetIds.has(id))) throw new BackupValidationError("link-article-image", { index });
    const preview = coerceLinkPreviewFields(item as Partial<LinkItem>);
    const previewAssetId =
      preview.previewAssetId && assetIds.has(preview.previewAssetId)
        ? preview.previewAssetId
        : null;
    const screenshots = linkScreenshots(item as Partial<LinkItem>).filter((shot) => assetIds.has(shot.assetId));

    const link: WithTextHistory<LinkItem> = coerceLinkScreenshotFields({
      id: item.id,
      type: "link",
      title: item.title,
      url: item.url,
      ...(article ? { article } : {}),
      ...(typeof item.noteContent === "string" ? { noteContent: item.noteContent } : {}),
      ...(item.noteFormat === "markdown" ? { noteFormat: "markdown" as const } : {}),
      ...preview,
      previewAssetId,
      ...(screenshots.length ? { screenshots } : {}),
      ...(typeof item.coverAssetId === "string" ? { coverAssetId: item.coverAssetId } : {}),
      tagIds: itemTagIds,
      collectionIds: itemCollectionIds,
      ...membership,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      ...trash,
      ...history,
    });
    return link;
  }

  if (item.type === "image") {
    if (item.captionFormat !== undefined && item.captionFormat !== "markdown") {
      throw new BackupValidationError("image-caption-format", { index });
    }
    const fields = coerceImageFields(item as Partial<ImageItem>);
    if (
      fields.assetIds.length === 0 ||
      fields.assetIds.some((id) => !assetIds.has(id))
    ) {
      throw new BackupValidationError("image-assets", { index });
    }
    if (fields.sourceUrl && !isHttpUrl(fields.sourceUrl)) {
      throw new BackupValidationError("image-source-url", { index });
    }

    let analysis;
    try { analysis = validateImageAnalysis(item.analysis, fields.assetIds); }
    catch (error) { throw new BackupValidationError("image-analysis", {}, { cause: error }); }
    const image: WithTextHistory<ImageItem> = {
      id: item.id,
      type: "image",
      title: item.title,
      assetIds: fields.assetIds,
      ...(analysis.length ? { analysis } : {}),
      ...(fields.sourceFileName ? { sourceFileName: fields.sourceFileName } : {}),
      sourceUrl: fields.sourceUrl,
      caption: fields.caption,
      ...(fields.captionFormat === "markdown" ? { captionFormat: "markdown" as const } : {}),
      tagIds: itemTagIds,
      collectionIds: itemCollectionIds,
      ...membership,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      ...trash,
      ...history,
    };
    return image;
  }

  if (item.type === "document") {
    let format: DocumentFormat | undefined;
    try { format = typeof item.sourceFileName === "string" ? documentFormat(item.sourceFileName, 0) : undefined; }
    catch (error) { throw new BackupValidationError("document-file", {}, { cause: error }); }
    if (format === undefined || format !== item.format ||
        typeof item.assetId !== "string" || !documentAssetIds.has(item.assetId) ||
        typeof item.noteContent !== "string" || (item.noteFormat !== undefined && item.noteFormat !== "markdown")) {
      throw new BackupValidationError("document-metadata");
    }
    return {
      id: item.id, type: "document", format: item.format as DocumentFormat, title: item.title,
      sourceFileName: item.sourceFileName as string, assetId: item.assetId as string, noteContent: item.noteContent as string,
      ...(item.noteFormat === "markdown" ? { noteFormat: "markdown" as const } : {}),
      tagIds: itemTagIds, collectionIds: itemCollectionIds, createdAt: item.createdAt, updatedAt: item.updatedAt,
      ...membership, ...trash, ...history,
    };
  }

  throw new BackupValidationError("item-type", { index });
}

/** Shared with binary video backups. Missing means an active item. */
export function parseTrashFields(deletedAt: unknown): { deletedAt?: number } {
  if (deletedAt === undefined) return {};
  if (typeof deletedAt !== "number" || !Number.isFinite(deletedAt) || deletedAt < 0) {
    throw new BackupValidationError("item-deleted-at");
  }
  return { deletedAt };
}
