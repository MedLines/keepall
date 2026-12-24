import { missingOriginalsMessage, type MissingOriginals } from "./missing-originals";

type Index = { index: number };
type Id = { id: string };
type IndexId = Index & Id;
type IdList = Index & { field: "tagIds" | "collectionIds" | "pinnedItemIds" };

/** The values a caller passes for each rejection. */
type CallerValues = {
  "not-object": object;
  "wrong-format": object;
  "unsupported-version": { latest: number };
  "exported-at": object;
  "items-array": object;
  "tags-array": object;
  "collections-array": object;
  "assets-array": object;
  "preferences-object": object;
  "pinned-array": object;
  "pinned-invalid": Index;
  "pinned-missing": Id;
  "pinned-duplicate": object;
  /** Wraps a ShortcutValidationError, kept as `cause`. */
  "invalid-shortcuts": object;
  "duplicate-id": Id & { kind: "tag" | "collection" | "asset" | "item" };
  "tag-object": Index;
  "tag-id": Index;
  "tag-name": Index;
  "tag-created-at": Index;
  "collection-object": Index;
  "collection-id": Index;
  "collection-name": Index;
  "collection-created-at": Index;
  "id-list-array": IdList;
  "id-list-entry": IdList & { entryIndex: number };
  "asset-object": Index;
  "asset-id": Index;
  "asset-mime-type": Index;
  "asset-byte-length": Index;
  "asset-data": Index;
  "asset-created-at": Index;
  "item-object": Index;
  "item-id": Index;
  "item-timestamps": Index;
  "item-collection-added-at": Index;
  "item-title": Index;
  "item-type": Index;
  "item-deleted-at": object;
  "note-content": Index;
  "note-format": Index;
  "note-missing-image": IndexId;
  "link-url": Index;
  "link-note": Index;
  "link-note-format": Index;
  "link-article": Index;
  "link-article-image": Index;
  "image-caption-format": Index;
  "image-assets": Index;
  "image-source-url": Index;
  /** Wraps an ImageAnalysisError, kept as `cause`. */
  "image-analysis": object;
  "document-metadata": object;
  /** Wraps the document's own validation error, kept as `cause`. */
  "document-file": object;
  "archive-documents-unsupported": object;
  "archive-documents-array": object;
  "archive-document-metadata": object;
  "document-original-damaged": object;
  /** Wraps the document's own validation error, kept as `cause`. */
  "document-original-invalid": object;
  "document-original-missing": object;
  "export-original-missing": MissingOriginals;
  "export-manifest-size": object;
  "archive-entries": object;
  "archive-manifest-size": object;
  "archive-manifest-json": object;
  "archive-manifest-object": object;
  "archive-unsupported": object;
  "archive-asset-path": object;
  "archive-video-metadata": object;
  "archive-duplicate-media": object;
  "archive-thumbnail-metadata": object;
  "archive-files-mismatch": object;
  "archive-video-item": object;
  "archive-pdf-unsupported": object;
  "archive-unreferenced-document": object;
  "archive-asset-missing": Id;
  "archive-asset-damaged": Id;
  "archive-video-missing": Id;
  "archive-video-damaged": Id;
  "archive-thumbnail-missing": object;
  "archive-thumbnail-damaged": object;
  "archive-unreadable": object;
  "automatic-manifest": object;
  "automatic-metadata": object;
  "not-json-or-zip": object;
  "backup-asset-invalid": Id;
  "backup-asset-damaged": Id;
};

/** Backup file field names and literals a message names. They are fixed per code, so callers don't pass them. */
const FIXED_VALUES = {
  "wrong-format": { format: "keepall" },
  "exported-at": { field: "exportedAt" },
  "pinned-array": { field: "pinnedCollectionIds" },
  "tag-created-at": { field: "createdAt" },
  "collection-created-at": { field: "createdAt" },
  "asset-mime-type": { field: "mimeType" },
  "asset-byte-length": { field: "byteLength" },
  "asset-data": { field: "dataBase64" },
  "asset-created-at": { field: "createdAt" },
  "item-timestamps": { field: "createdAt", otherField: "updatedAt" },
  "item-collection-added-at": { field: "collectionAddedAt" },
  "item-deleted-at": { field: "deletedAt" },
  "image-assets": { field: "assetIds" },
  "image-source-url": { field: "sourceUrl" },
} as const satisfies { [C in keyof CallerValues]?: Record<string, string> };

type FixedValues = typeof FIXED_VALUES;

/** The values each rejection carries. The UI passes them to the message for its code. */
export type BackupValidationValues = {
  [C in keyof CallerValues]: CallerValues[C] & (C extends keyof FixedValues ? FixedValues[C] : unknown);
};

export type BackupValidationCode = keyof BackupValidationValues;

const causeMessage = (cause: unknown, fallback: string) => cause instanceof Error ? cause.message : fallback;

/** English for logs and agents. People read the catalogue message for the code instead. */
const ENGLISH: { [C in BackupValidationCode]: (values: BackupValidationValues[C], cause: unknown) => string } = {
  "not-object": () => "Backup must be a JSON object",
  "wrong-format": ({ format }) => `Backup format must be "${format}"`,
  "unsupported-version": ({ latest }) => `Unsupported backup version (supported: 1-${latest})`,
  "exported-at": ({ field }) => `Backup ${field} must be a number`,
  "items-array": () => "Backup items must be an array",
  "tags-array": () => "Backup tags must be an array",
  "collections-array": () => "Backup collections must be an array",
  "assets-array": () => "Backup assets must be an array when present",
  "preferences-object": () => "Backup preferences must be an object",
  "pinned-array": ({ field }) => `Backup preferences need ${field} as an array`,
  "pinned-invalid": ({ index }) => `Backup preferences have an invalid pinned collection at ${index}`,
  "pinned-missing": ({ id }) => `Backup preferences reference missing collection id: ${id}`,
  "pinned-duplicate": () => "Backup preferences contain duplicate pinned collection ids",
  "invalid-shortcuts": (_, cause) => causeMessage(cause, "Invalid app shortcuts"),
  "duplicate-id": ({ kind, id }) => `Duplicate ${kind} id: ${id}`,
  "tag-object": ({ index }) => `Tag at index ${index} must be an object`,
  "tag-id": ({ index }) => `Tag at index ${index} needs a non-empty id`,
  "tag-name": ({ index }) => `Tag at index ${index} needs a non-empty name`,
  "tag-created-at": ({ index, field }) => `Tag at index ${index} needs a numeric ${field}`,
  "collection-object": ({ index }) => `Collection at index ${index} must be an object`,
  "collection-id": ({ index }) => `Collection at index ${index} needs a non-empty id`,
  "collection-name": ({ index }) => `Collection at index ${index} needs a non-empty name`,
  "collection-created-at": ({ index, field }) => `Collection at index ${index} needs a numeric ${field}`,
  "id-list-array": ({ index, field }) => `Item at index ${index} needs ${field} as an array`,
  "id-list-entry": ({ index, field, entryIndex }) => `Item at index ${index} has an invalid ${field} entry at ${entryIndex}`,
  "asset-object": ({ index }) => `Asset at index ${index} must be an object`,
  "asset-id": ({ index }) => `Asset at index ${index} needs a non-empty id`,
  "asset-mime-type": ({ index, field }) => `Asset at index ${index} needs a non-empty ${field}`,
  "asset-byte-length": ({ index, field }) => `Asset at index ${index} needs a non-negative ${field}`,
  "asset-data": ({ index, field }) => `Asset at index ${index} needs ${field}`,
  "asset-created-at": ({ index, field }) => `Asset at index ${index} needs a numeric ${field}`,
  "item-object": ({ index }) => `Item at index ${index} must be an object`,
  "item-id": ({ index }) => `Item at index ${index} needs a non-empty id`,
  "item-timestamps": ({ index, field, otherField }) => `Item at index ${index} needs numeric ${field} and ${otherField}`,
  "item-collection-added-at": ({ index, field }) => `Item at index ${index} needs a numeric ${field}`,
  "item-title": ({ index }) => `Item at index ${index} needs a string title`,
  "item-type": ({ index }) => `Item at index ${index} has an unsupported type`,
  "item-deleted-at": ({ field }) => `Item has an invalid ${field} timestamp`,
  "note-content": ({ index }) => `Note at index ${index} needs non-empty content`,
  "note-format": ({ index }) => `Note at index ${index} has an unknown format`,
  "note-missing-image": ({ index, id }) => `Note at index ${index} references missing image: ${id}`,
  "link-url": ({ index }) => `Link at index ${index} needs an http or https URL`,
  "link-note": ({ index }) => `Link at index ${index} has an invalid personal note`,
  "link-note-format": ({ index }) => `Link at index ${index} has an unknown note format`,
  "link-article": ({ index }) => `Link at index ${index} has an invalid saved article`,
  "link-article-image": ({ index }) => `Link at index ${index} has a missing article image`,
  "image-caption-format": ({ index }) => `Image at index ${index} has an unknown caption format`,
  "image-assets": ({ index, field }) => `Image at index ${index} needs known ${field}`,
  "image-source-url": ({ index, field }) => `Image at index ${index} ${field} must be http or https`,
  "image-analysis": (_, cause) => causeMessage(cause, "Invalid image analysis"),
  "document-metadata": () => "Document metadata or original is invalid. Use a ZIP backup containing the original file.",
  "document-file": (_, cause) => causeMessage(cause, "Invalid document"),
  "archive-documents-unsupported": () => "This archive version does not support documents.",
  "archive-documents-array": () => "Archive documents must be an array.",
  "archive-document-metadata": () => "Archive has invalid document metadata.",
  "document-original-damaged": () => "Document original is damaged.",
  "document-original-invalid": (_, cause) => causeMessage(cause, "Document original is invalid."),
  "document-original-missing": () => "Document original is missing or damaged.",
  "export-original-missing": missingOriginalsMessage,
  "export-manifest-size": () => "Your library has too much text for one backup file, so no backup was made. Permanently delete some long saved articles or notes, then try again.",
  "archive-entries": () => "Archive has missing or duplicate entries",
  "archive-manifest-size": () => "Archive manifest is too large",
  "archive-manifest-json": () => "Archive manifest is invalid JSON",
  "archive-manifest-object": () => "Archive manifest must be an object",
  "archive-unsupported": () => "Unsupported archive format",
  "archive-asset-path": () => "Archive has an invalid asset path",
  "archive-video-metadata": () => "Archive has invalid video metadata",
  "archive-duplicate-media": () => "Archive has duplicate media ids",
  "archive-thumbnail-metadata": () => "Archive has invalid thumbnail metadata",
  "archive-files-mismatch": () => "Archive files do not match its manifest",
  "archive-video-item": () => "Archive has an invalid video item",
  "archive-pdf-unsupported": () => "This archive version does not support PDFs.",
  "archive-unreferenced-document": () => "Archive has an unreferenced document original.",
  "archive-asset-missing": ({ id }) => `Archive asset is missing or damaged: ${id}`,
  "archive-asset-damaged": ({ id }) => `Archive asset is damaged: ${id}`,
  "archive-video-missing": ({ id }) => `Archive video is missing or damaged: ${id}`,
  "archive-video-damaged": ({ id }) => `Archive video is damaged: ${id}`,
  "archive-thumbnail-missing": () => "Archive thumbnail is missing or damaged",
  "archive-thumbnail-damaged": () => "Archive thumbnail is damaged",
  "archive-unreadable": () => "Could not read backup archive",
  "automatic-manifest": () => "Automatic backup manifest is missing or damaged",
  "automatic-metadata": () => "Automatic backup metadata is invalid",
  "not-json-or-zip": () => "Backup file is not valid JSON or ZIP",
  "backup-asset-invalid": ({ id }) => `Backup asset is invalid: ${id}`,
  "backup-asset-damaged": ({ id }) => `Backup asset is damaged: ${id}`,
};

export const BACKUP_VALIDATION_CODES = Object.keys(ENGLISH) as BackupValidationCode[];

/** Rejections of the library itself, before a backup file exists. Their messages say what to do. */
export type BackupExportCode = "export-manifest-size" | "export-original-missing";

export function isBackupExportError(error: unknown): error is BackupValidationError<BackupExportCode> {
  return error instanceof BackupValidationError && (error.code === "export-manifest-size" || error.code === "export-original-missing");
}

type ValuesArgument<C extends BackupValidationCode> = object extends CallerValues[C]
  ? [values?: CallerValues[C], options?: { cause?: unknown }]
  : [values: CallerValues[C], options?: { cause?: unknown }];

/**
 * Why a backup file was rejected. The UI maps `code` and `values` to a message; the English
 * `message` stays for logs. Codes that wrap another rejection keep it as `cause`.
 */
export class BackupValidationError<C extends BackupValidationCode = BackupValidationCode> extends Error {
  readonly values: BackupValidationValues[C];

  constructor(readonly code: C, ...[values, options]: ValuesArgument<C>) {
    const fixed = (FIXED_VALUES as Partial<Record<BackupValidationCode, object>>)[code];
    const resolved = { ...values, ...fixed } as BackupValidationValues[C];
    super(ENGLISH[code](resolved, options?.cause), options);
    this.values = resolved;
    this.name = "BackupValidationError";
  }
}
