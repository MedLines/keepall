import type { DocumentAsset, DocumentItem } from "@/domain/document";
import { parseArchiveDocuments, readArchiveDocuments, type ArchiveDocument } from "./document-archive";
import { BlobReader, BlobWriter, TextWriter, Uint8ArrayWriter, ZipReader, ZipWriter } from "@zip.js/zip.js";
import { BackupValidationError, KEEPALL_BACKUP_VERSION, parseTrashFields, parseKeepallBackup, summarizeBackupContents, type BackupCounts, type KeepallBackup } from "@/domain/backup";
import { base64ToBytes } from "@/domain/backup-encoding";
import { parseTextHistory } from "@/domain/text-history";
import { findMissingOriginals } from "@/domain/missing-originals";
import { assetToBlob, hashAssetBytes, inertAssetMime } from "@/domain/asset";
import { MAX_LOCAL_IMAGE_BYTES } from "@/domain/image";
import { MAX_LOCAL_VIDEO_BYTES, type VideoItem } from "@/domain/video";
import { importKeepallBackupMerge, replaceValidatedBackup } from "./backup";
import type { KeepallMergeSummary } from "./backup";
import type { BackupImportProgress } from "@/domain/backup";
import type { Thumbnail, VideoAsset } from "./db";
import { readBackupSnapshot, withoutDanglingReferences, type BackupSnapshot } from "./backup-snapshot";
import { parseAutomaticBackupIdentity, type AutomaticBackupIdentity } from "@/domain/automatic-backup";
import { abortable } from "@/lib/abortable";

const ARCHIVE_VERSION = 10;
/**
 * The largest manifest an archive can have, in bytes. The manifest holds every item's text, and saved
 * articles store theirs twice, so 250 MiB fits about 7,000 articles of 18 KB. Reading parses it as one
 * string: UTF-8 never has fewer bytes than the string has characters, so this stays below the shortest
 * limit in use (2^28 - 16 characters, 32-bit Chrome). It does not limit the memory that parsing takes.
 */
export const MAX_ARCHIVE_MANIFEST_BYTES = 250 * 1024 * 1024;

/**
 * Keepall has always stored manifests uncompressed. A compressed one comes from another tool, and a small
 * file can expand to a manifest that fills memory, so it gets the lower limit that every manifest used to have.
 */
const MANIFEST_LIMITS = { stored: MAX_ARCHIVE_MANIFEST_BYTES, compressed: 50 * 1024 * 1024 };
const STORED = 0;

function manifestFits(entry: { compressionMethod: number; uncompressedSize: number }, limits = MANIFEST_LIMITS): boolean {
  return entry.uncompressedSize <= (entry.compressionMethod === STORED ? limits.stored : limits.compressed);
}
const UUID = "[0-9a-f-]{36}";
const assetPath = new RegExp(`^assets/(${UUID})\\.bin$`, "i");
const videoPath = new RegExp(`^videos/(${UUID})\\.bin$`, "i");
const thumbnailPath = new RegExp(`^thumbnails/(${UUID})\\.bin$`, "i");

type ArchiveAsset = Omit<KeepallBackup["assets"][number], "dataBase64"> & { path: string };
type ArchiveVideo = { id: string; mimeType: string; byteLength: number; createdAt: number; path: string };
type ArchiveThumbnail = { assetId: string; mimeType: string; byteLength: number; path: string };
type ArchiveManifest = Omit<KeepallBackup, "assets"> & { assets: ArchiveAsset[]; videos: ArchiveVideo[]; thumbnails: ArchiveThumbnail[]; documents: ArchiveDocument[]; automaticBackup?: AutomaticBackupIdentity };

/** The manifest file. Fails when Keepall could not read it back. */
function manifestFile(manifest: ArchiveManifest, maxBytes: number): Blob {
  let text: string;
  try {
    text = JSON.stringify(manifest);
  } catch (error) {
    // The browser could not build a string this long.
    if (error instanceof RangeError) throw new BackupValidationError("export-manifest-size", {}, { cause: error });
    throw error;
  }
  const file = new Blob([text], { type: "text/plain" });
  if (file.size > maxBytes) throw new BackupValidationError("export-manifest-size");
  return file;
}

export async function exportKeepallArchive(
  exportedAt = Date.now(),
  automaticBackup?: AutomaticBackupIdentity,
  snapshot?: BackupSnapshot,
  maxManifestBytes = MAX_ARCHIVE_MANIFEST_BYTES,
): Promise<Blob> {
  const { items, tags, collections, assets, videos, thumbnails, preferences, documents: allDocuments } =
    withoutDanglingReferences(snapshot ?? await readBackupSnapshot());
  const referenced = new Set(items.filter((item) => item.type === "document").map((item) => item.assetId));
  const documents = allDocuments.filter((asset) => referenced.has(asset.id));
  const idsOf = (originals: { id: string }[]) => new Set(originals.map((original) => original.id));
  const missing = findMissingOriginals(items, { images: idsOf(assets), videos: idsOf(videos), documents: idsOf(documents) });
  if (missing) throw new BackupValidationError("export-original-missing", missing);
  const manifest: ArchiveManifest = {
    format: "keepall", version: ARCHIVE_VERSION, exportedAt,
    items, tags, collections,
    assets: assets.map(({ id, mimeType, byteLength, contentHash, createdAt }) => ({
      id, mimeType, byteLength, contentHash, createdAt, path: `assets/${id}.bin`,
    })),
    videos: videos.map(({ id, mimeType, byteLength, createdAt }) => ({
      id, mimeType, byteLength, createdAt, path: `videos/${id}.bin`,
    })),
    thumbnails: thumbnails.map(({ assetId, blob }) => ({
      assetId, mimeType: blob.type, byteLength: blob.size, path: `thumbnails/${assetId}.bin`,
    })),
    documents: documents.map(({ id, byteLength, contentHash, createdAt }) => ({ id, byteLength, contentHash, createdAt, path: `documents/${id}.bin` })),
    preferences,
    automaticBackup: parseAutomaticBackupIdentity(automaticBackup),
  };
  const manifestBlob = manifestFile(manifest, maxManifestBytes);
  const supportsBlobStream = typeof Blob.prototype.stream === "function";
  const writer = supportsBlobStream
    ? new ZipWriter(new BlobWriter("application/zip"), { level: 0 })
    : new ZipWriter(new Uint8ArrayWriter(), { level: 0 });
  try {
    await writer.add("manifest.json", new BlobReader(manifestBlob));
    for (const asset of assets) {
      await writer.add(`assets/${asset.id}.bin`, new BlobReader(assetToBlob(asset)));
    }
    for (const video of videos) {
      await writer.add(`videos/${video.id}.bin`, new BlobReader(video.blob));
    }
    for (const document of documents) {
      await writer.add(`documents/${document.id}.bin`, new BlobReader(new Blob([new Uint8Array(document.bytes)])));
    }
    for (const thumbnail of thumbnails) {
      await writer.add(`thumbnails/${thumbnail.assetId}.bin`, new BlobReader(thumbnail.blob));
    }
    const archive = await writer.close();
    return archive instanceof Blob ? archive : new Blob([new Uint8Array(archive)], { type: "application/zip" });
  } catch (error) {
    await writer.close();
    throw error;
  }
}

/**
 * Checks every file in the archive. For callers that only validate, `keepMedia: false` releases each file
 * after its check and doesn't read the text of PDFs.
 */
async function readArchive(file: Blob, signal?: AbortSignal, keepMedia = true, manifestLimits = MANIFEST_LIMITS): Promise<{
  backup: KeepallBackup;
  binaryAssets: Map<string, Uint8Array>;
  videoAssets: VideoAsset[];
  thumbnails: Thumbnail[];
  documentAssets: DocumentAsset[];
  automaticBackup?: AutomaticBackupIdentity;
}> {
  const reader = new ZipReader(new BlobReader(file));
  try {
    const entries = await abortable(reader.getEntries(), signal);
    const byName = new Map(entries.map((entry) => [entry.filename, entry]));
    const manifestEntry = byName.get("manifest.json");
    if (byName.size !== entries.length || !manifestEntry || manifestEntry.directory) {
      throw new BackupValidationError("archive-entries");
    }
    if (!manifestFits(manifestEntry, manifestLimits)) {
      throw new BackupValidationError("archive-manifest-size");
    }
    const manifestText = await manifestEntry.getData(new TextWriter(), { signal });
    let raw: unknown;
    try { raw = JSON.parse(manifestText); }
    catch { throw new BackupValidationError("archive-manifest-json"); }
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new BackupValidationError("archive-manifest-object");
    }
    const candidate = raw as Record<string, unknown>;
    if (candidate.format !== "keepall" || ![6, 8, 9, ARCHIVE_VERSION].includes(candidate.version as number) ||
        !Array.isArray(candidate.assets) || !Array.isArray(candidate.videos) ||
        !Array.isArray(candidate.thumbnails) || !Array.isArray(candidate.items)) {
      throw new BackupValidationError("archive-unsupported");
    }
    const assets = candidate.assets as Record<string, unknown>[];
    const videos = candidate.videos as Record<string, unknown>[];
    const thumbnailRecords = candidate.thumbnails as Record<string, unknown>[];
    const documents = parseArchiveDocuments(candidate.documents, candidate.version === 9 || candidate.version === ARCHIVE_VERSION);
    const paths = new Set<string>(documents.map((record) => record.path));
    for (const record of assets) {
      if (!record || typeof record.id !== "string" || typeof record.path !== "string" ||
          !assetPath.test(record.path) || record.path !== `assets/${record.id}.bin` || paths.has(record.path) ||
          typeof record.byteLength !== "number" || !Number.isSafeInteger(record.byteLength) ||
          record.byteLength < 1 || record.byteLength > MAX_LOCAL_IMAGE_BYTES) {
        throw new BackupValidationError("archive-asset-path");
      }
      paths.add(record.path);
    }
    for (const record of videos) {
      if (!record || typeof record.id !== "string" || typeof record.path !== "string" ||
          !videoPath.test(record.path) || record.path !== `videos/${record.id}.bin` || paths.has(record.path) ||
          (record.mimeType !== "video/mp4" && record.mimeType !== "video/webm") ||
          typeof record.byteLength !== "number" || !Number.isSafeInteger(record.byteLength) ||
          record.byteLength < 1 || record.byteLength > MAX_LOCAL_VIDEO_BYTES ||
          typeof record.createdAt !== "number" || !Number.isFinite(record.createdAt)) {
        throw new BackupValidationError("archive-video-metadata");
      }
      paths.add(record.path);
    }
    const mediaIds = new Set([...assets, ...videos, ...documents].map((record) => record.id));
    if (mediaIds.size !== assets.length + videos.length + documents.length) {
      throw new BackupValidationError("archive-duplicate-media");
    }
    for (const record of thumbnailRecords) {
      if (!record || typeof record.assetId !== "string" ||
          typeof record.path !== "string" || !thumbnailPath.test(record.path) ||
          record.path !== `thumbnails/${record.assetId}.bin` || paths.has(record.path) ||
          !["image/webp", "image/png", "image/jpeg"].includes(record.mimeType as string) ||
          typeof record.byteLength !== "number" || !Number.isSafeInteger(record.byteLength) ||
          record.byteLength < 1 || record.byteLength > 2 * 1024 * 1024) {
        throw new BackupValidationError("archive-thumbnail-metadata");
      }
      paths.add(record.path);
    }
    if (entries.length !== paths.size + 1 || [...paths].some((path) => !byName.has(path))) {
      throw new BackupValidationError("archive-files-mismatch");
    }
    const videoItems = (candidate.items as Record<string, unknown>[]).filter((item) => item?.type === "video");
    const ids = new Set(videos.map((video) => video.id));
    const seen = new Set<string>();
    const referencedVideoIds = new Set<string>();
    for (const item of videoItems) {
      parseTrashFields(item.deletedAt);
      if (typeof item.id !== "string" || seen.has(item.id) || typeof item.assetId !== "string" ||
          !ids.has(item.assetId) || referencedVideoIds.has(item.assetId) ||
          typeof item.title !== "string" || !item.title.trim() ||
          typeof item.sourceFileName !== "string" || !item.sourceFileName.trim() ||
          (item.noteContent !== undefined && typeof item.noteContent !== "string") ||
          (item.noteFormat !== undefined && item.noteFormat !== "plain" && item.noteFormat !== "markdown") ||
          !Array.isArray(item.tagIds) || item.tagIds.some((id: unknown) => typeof id !== "string") ||
          new Set(item.tagIds).size !== item.tagIds.length ||
          !Array.isArray(item.collectionIds) || item.collectionIds.length > 1 ||
          item.collectionIds.some((id: unknown) => typeof id !== "string") ||
          typeof item.createdAt !== "number" || !Number.isFinite(item.createdAt) ||
          typeof item.updatedAt !== "number" || !Number.isFinite(item.updatedAt)) {
        throw new BackupValidationError("archive-video-item");
      }
      seen.add(item.id);
      referencedVideoIds.add(item.assetId);
    }
    // Older exports could include a video no item uses, or a thumbnail whose original is gone. Leave them out.
    const usedVideos = videos.filter((video) => referencedVideoIds.has(video.id as string));
    const originalIds = new Set([...assets, ...usedVideos].map((record) => record.id));
    const usedThumbnails = thumbnailRecords.filter((record) => originalIds.has(record.assetId));
    const backup = parseKeepallBackup({
      ...candidate, version: KEEPALL_BACKUP_VERSION,
      items: (candidate.items as Record<string, unknown>[]).filter((item) => item?.type !== "video"),
      assets: assets.map(({ id, mimeType, byteLength, contentHash, createdAt }) => ({
        id, mimeType, byteLength, contentHash, createdAt, dataBase64: "AA==",
      })),
    }, new Set(documents.map((record) => record.id)));
    const documentRefs = new Set(backup.items.filter((item) => item.type === "document").map((item) => item.assetId));
    if (candidate.version !== ARCHIVE_VERSION && backup.items.some(item => item.type === "document" && item.format === "pdf")) {
      throw new BackupValidationError("archive-pdf-unsupported");
    }
    if (documentRefs.size !== documents.length) throw new BackupValidationError("archive-unreferenced-document");
    const validTagIds = new Set(backup.tags.map((tag) => tag.id));
    const validCollectionIds = new Set(backup.collections.map((collection) => collection.id));
    const repeated = backup.items.find((item) => seen.has(item.id));
    if (repeated) throw new BackupValidationError("duplicate-id", { kind: "item", id: repeated.id });
    backup.items.push(...videoItems.map(({ earlierTexts, ...item }) => ({
      ...item, ...parseTextHistory(earlierTexts), noteContent: item.noteContent ?? "",
      tagIds: (item.tagIds as string[]).filter((id) => validTagIds.has(id)),
      collectionIds: (item.collectionIds as string[]).filter((id) => validCollectionIds.has(id)),
    })) as VideoItem[]);
    const restoredAssets = new Map(backup.assets.map((asset) => [asset.id, asset]));
    const binaryAssets = new Map<string, Uint8Array>();
    for (const record of assets) {
      const entry = byName.get(record.path as string);
      if (!entry || entry.directory || entry.uncompressedSize !== record.byteLength) throw new BackupValidationError("archive-asset-missing", { id: record.id as string });
      const bytes = await entry.getData(new Uint8ArrayWriter(), { signal });
      if (bytes.byteLength !== record.byteLength ||
          (record.contentHash && await hashAssetBytes(bytes) !== record.contentHash)) {
        throw new BackupValidationError("archive-asset-damaged", { id: record.id as string });
      }
      const restored = restoredAssets.get(record.id as string)!;
      restored.mimeType = inertAssetMime(restored.mimeType, bytes);
      if (keepMedia) binaryAssets.set(record.id as string, bytes);
    }
    const documentItems = backup.items.filter((item): item is DocumentItem => item.type === "document");
    const documentAssets: DocumentAsset[] = [];
    for (const document of documents) {
      const originals = await readArchiveDocuments([document], async (path, size) => {
        const entry = byName.get(path);
        if (!entry || entry.directory || entry.uncompressedSize !== size) throw new BackupValidationError("document-original-missing");
        return entry.getData(new Uint8ArrayWriter(), { signal });
      }, documentItems, keepMedia);
      if (keepMedia) documentAssets.push(...originals);
    }
    const videoAssets: VideoAsset[] = [];
    for (const record of usedVideos) {
      const entry = byName.get(record.path as string);
      if (!entry || entry.directory || entry.uncompressedSize !== record.byteLength) throw new BackupValidationError("archive-video-missing", { id: record.id as string });
      const blob = typeof Blob.prototype.stream === "function"
        ? await entry.getData(new BlobWriter(record.mimeType as string), { signal })
        : new Blob([new Uint8Array(await entry.getData(new Uint8ArrayWriter(), { signal }))], { type: record.mimeType as string });
      if (blob.size !== record.byteLength) {
        throw new BackupValidationError("archive-video-damaged", { id: record.id as string });
      }
      if (keepMedia) videoAssets.push({
        id: record.id as string, mimeType: record.mimeType as string,
        byteLength: blob.size, blob,
        createdAt: record.createdAt as number,
      });
    }
    const thumbnails: Thumbnail[] = [];
    for (const record of usedThumbnails) {
      const entry = byName.get(record.path as string);
      if (!entry || entry.directory || entry.uncompressedSize !== record.byteLength) throw new BackupValidationError("archive-thumbnail-missing");
      const bytes = await entry.getData(new Uint8ArrayWriter(), { signal });
      if (bytes.byteLength !== record.byteLength) throw new BackupValidationError("archive-thumbnail-damaged");
      if (keepMedia) thumbnails.push({ assetId: record.assetId as string, blob: new Blob([new Uint8Array(bytes)], { type: record.mimeType as string }) });
    }
    return { backup, binaryAssets, videoAssets, thumbnails, documentAssets, automaticBackup: parseAutomaticBackupIdentity(candidate.automaticBackup) };
  } catch (error) {
    if (signal?.aborted) throw signal.reason;
    if (error instanceof BackupValidationError) throw error;
    throw new BackupValidationError("archive-unreadable");
  } finally {
    await reader.close();
  }
}

export async function validateKeepallArchive(file: Blob, manifestLimits = MANIFEST_LIMITS) {
  const { backup, automaticBackup } = await readArchive(file, undefined, false, manifestLimits);
  return { exportedAt: backup.exportedAt, automaticBackup };
}

/** Read ownership metadata for files already verified when their completion record was written. */
export async function readAutomaticBackupMetadata(file: Blob) {
  const reader = new ZipReader(new BlobReader(file));
  try {
    const entries = await reader.getEntries();
    const manifests = entries.filter((entry) => entry.filename === "manifest.json");
    const manifest = manifests[0];
    if (manifests.length !== 1 || !manifest || manifest.directory || !manifestFits(manifest)) {
      throw new BackupValidationError("automatic-manifest");
    }
    const raw: unknown = JSON.parse(await manifest.getData(new TextWriter()));
    if (!raw || typeof raw !== "object" || !("format" in raw) || raw.format !== "keepall" ||
        !("version" in raw) || ![8, 9, ARCHIVE_VERSION].includes(raw.version as number) ||
        !("exportedAt" in raw) || typeof raw.exportedAt !== "number" || !Number.isFinite(raw.exportedAt) ||
        !("automaticBackup" in raw)) {
      throw new BackupValidationError("automatic-metadata");
    }
    return { exportedAt: raw.exportedAt, automaticBackup: parseAutomaticBackupIdentity(raw.automaticBackup) };
  } finally {
    await reader.close();
  }
}

export async function importKeepallArchiveReplace(file: Blob): Promise<KeepallBackup> {
  const { backup, binaryAssets, videoAssets, thumbnails, documentAssets } = await readArchive(file);
  return replaceValidatedBackup(backup, binaryAssets, videoAssets, thumbnails, documentAssets);
}

export async function importKeepallArchiveMerge(file: Blob) {
  const { backup, binaryAssets, videoAssets, thumbnails, documentAssets } = await readArchive(file);
  const videoItems = backup.items.filter((item): item is VideoItem => item.type === "video");
  return importKeepallBackupMerge(
    { ...backup, items: backup.items.filter((item) => item.type !== "video" && item.type !== "document") },
    binaryAssets,
    { items: videoItems, assets: videoAssets, thumbnails },
    { items: backup.items.filter((item): item is DocumentItem => item.type === "document"), assets: documentAssets },
  );
}

export type PreparedBackup = Readonly<{
  name: string;
  size: number;
  exportedAt: number;
  counts: BackupCounts;
  replace: (onProgress?: (progress: BackupImportProgress) => void, signal?: AbortSignal) => Promise<string[]>;
  merge: (onProgress?: (progress: BackupImportProgress) => void, signal?: AbortSignal) => Promise<KeepallMergeSummary>;
}>;

/** Validate and retain one owned decode for the exact file the user reviews. */
export async function prepareBackupFile(file: File, signal?: AbortSignal): Promise<PreparedBackup> {
  const signature = new Uint8Array(await abortable(file.slice(0, 4).arrayBuffer(), signal));
  let payload: Awaited<ReturnType<typeof readArchive>>;
  if (signature[0] === 0x50 && signature[1] === 0x4b) {
    payload = await readArchive(file, signal);
  } else {
    let raw: unknown;
    try { raw = JSON.parse(await abortable(file.text(), signal)) as unknown; }
    catch { if (signal?.aborted) throw signal.reason; throw new BackupValidationError("not-json-or-zip"); }
    const backup = parseKeepallBackup(raw);
    const binaryAssets = new Map<string, Uint8Array>();
    for (const record of backup.assets) {
      signal?.throwIfAborted();
      let bytes: Uint8Array;
      try {
        bytes = base64ToBytes(record.dataBase64);
      } catch {
        throw new BackupValidationError("backup-asset-invalid", { id: record.id });
      }
      if (bytes.byteLength !== record.byteLength || bytes.byteLength > MAX_LOCAL_IMAGE_BYTES ||
          (record.contentHash && await hashAssetBytes(bytes) !== record.contentHash)) {
        throw new BackupValidationError("backup-asset-damaged", { id: record.id });
      }
      record.mimeType = inertAssetMime(record.mimeType, bytes);
      binaryAssets.set(record.id, bytes);
    }
    payload = { backup, binaryAssets, videoAssets: [], thumbnails: [], documentAssets: [] };
  }
  const { backup, binaryAssets, videoAssets, thumbnails, documentAssets } = payload;
  signal?.throwIfAborted();
  const counts = summarizeBackupContents(backup.items, backup.tags.length,
    backup.collections.length, backup.assets.length, videoAssets.length, documentAssets.length);
  return Object.freeze({
    name: file.name,
    size: file.size,
    exportedAt: backup.exportedAt,
    counts,
    replace: async (onProgress, signal) => {
      await replaceValidatedBackup(backup, binaryAssets, videoAssets, thumbnails, documentAssets, onProgress, signal);
      return backup.items.filter((item) => item.type === "link").map((item) => item.id);
    },
    merge: async (onProgress, signal) => {
      const videoItems = backup.items.filter((item): item is VideoItem => item.type === "video");
      const { summary } = await importKeepallBackupMerge(
        { ...backup, items: backup.items.filter((item) => item.type !== "video" && item.type !== "document") },
        binaryAssets, { items: videoItems, assets: videoAssets, thumbnails },
        { items: backup.items.filter((item): item is DocumentItem => item.type === "document"), assets: documentAssets },
        onProgress, signal,
      );
      return summary;
    },
  });
}
