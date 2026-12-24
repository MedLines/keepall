import Dexie, { type EntityTable, type Table } from "dexie";
import type { DocumentAsset } from "@/domain/document";
import type { Asset } from "@/domain/asset";
import type { Collection } from "@/domain/collection";
import type { Item } from "@/domain/item";
import type { LibraryPreferences } from "@/domain/library-preferences";
import type { Tag } from "@/domain/tag";
import { keepTextHistory } from "./text-history";
import { trackBackupRevision, type BackupRevision } from "./backup-revision";
import type { BackupFolderSettings } from "./backup-settings";
import type { AgentPairing } from "./agent-pairings";
import type { AgentChangeEntry, AgentProposal } from "./agent-changes";
import type { AgentFileRow } from "./agent-files";
import { backfillLinkUrlKeysAfterOpen, maintainLinkUrlKeys, markLinkUrlKeysCompleteOnCreate, type LinkUrlKeyBackfillState, type LinkUrlKeyRow } from "./link-url-key";

export const KEEPALL_DB_NAME = "keepall";

export type Thumbnail = { assetId: string; blob: Blob };
export type PreviewLayout = { assetId: string; width: number; height: number };
export type VideoAsset = { id: string; mimeType: string; byteLength: number; blob: Blob; createdAt: number };

export type KeepallDB = Dexie & {
  items: EntityTable<Item, "id">;
  tags: EntityTable<Tag, "id">;
  collections: EntityTable<Collection, "id">;
  assets: EntityTable<Asset, "id">;
  thumbnails: EntityTable<Thumbnail, "assetId">;
  previewLayouts: EntityTable<PreviewLayout, "assetId">;
  videoAssets: EntityTable<VideoAsset, "id">;
  preferences: EntityTable<LibraryPreferences, "id">;
  documentAssets: EntityTable<DocumentAsset, "id">;
  backupState: EntityTable<BackupRevision, "id">;
  backupSettings: EntityTable<BackupFolderSettings, "id">;
  agentPairings: EntityTable<AgentPairing, "id">;
  agentProposals: EntityTable<AgentProposal, "id">;
  agentChanges: EntityTable<AgentChangeEntry, "id">;
  agentFiles: EntityTable<AgentFileRow, "id">;
  linkUrlKeys: Table<LinkUrlKeyRow | LinkUrlKeyBackfillState, string | number>;
};

function createKeepallDb(): KeepallDB {
  const db = new Dexie(KEEPALL_DB_NAME) as KeepallDB;

  db.version(1).stores({
    items: "id, type, createdAt",
  });

  db.version(2).stores({
    items: "id, type, createdAt",
    tags: "id, name",
  });

  db.version(3).stores({
    items: "id, type, createdAt",
    tags: "id, name",
    collections: "id, name",
  });

  db.version(4).stores({
    items: "id, type, createdAt",
    tags: "id, name",
    collections: "id, name",
    assets: "id",
  });

  db.version(5).stores({
    items: "id, type, createdAt",
    tags: "id, name",
    collections: "id, name",
    assets: "id, contentHash",
  });

  db.version(6).stores({
    items: "id, type, createdAt",
    tags: "id, name",
    collections: "id, name",
    assets: "id, contentHash",
    preferences: "id",
  });

  db.version(7).stores({
    items: "id, type, createdAt",
    tags: "id, name",
    collections: "id, name",
    assets: "id, contentHash",
    preferences: "id",
    thumbnails: "assetId",
  });

  db.version(8).stores({
    items: "id, type, createdAt",
    tags: "id, name",
    collections: "id, name",
    assets: "id, contentHash",
    preferences: "id",
    thumbnails: "assetId",
    videoAssets: "id",
  });

  db.version(9).stores({ backupSettings: "id" });

  db.version(10).stores({ backupState: "id" });
  db.version(11).stores({ documentAssets: "id, contentHash" });
  db.version(12).stores({ previewLayouts: "assetId" });
  // Device-local agent pairings. Never exported: the pair key must not travel inside backups.
  db.version(13).stores({ agentPairings: "id" });
  // Agent suggestions and the journal of applied agent changes, with a before-copy of every touched row.
  // Device-local like pairings, and outside backups.
  db.version(14).stores({ agentProposals: "id, pairingId, status", agentChanges: "id, pairingId, createdAt, requestId" });
  // Files an agent saved that wait for the user's review. Device-local, outside backups, deleted once decided.
  db.version(15).stores({ agentFiles: "id, requestId" });
  // Each link's normalized URL, so duplicate checks read only the matching rows. Derived data: device-local, outside
  // backups. No upgrade step: existing links are filled in after the database opens (backfillLinkUrlKeysAfterOpen).
  // One-way: code before version 16 cannot open the database; roll back by shipping a version that drops the table.
  db.version(16).stores({ linkUrlKeys: "id, urlKey" });
  trackBackupRevision(db);
  maintainLinkUrlKeys(db);
  keepTextHistory(db);
  markLinkUrlKeysCompleteOnCreate(db);
  backfillLinkUrlKeysAfterOpen(db);

  return db;
}

let db: KeepallDB | undefined;

export function getDb(): KeepallDB {
  if (typeof indexedDB === "undefined") {
    throw new Error("IndexedDB is not available");
  }

  db ??= createKeepallDb();
  return db;
}

export async function deleteKeepallDatabase(): Promise<void> {
  if (db) {
    db.close();
    db = undefined;
  }

  await Dexie.delete(KEEPALL_DB_NAME);
}
