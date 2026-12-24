import { hashAssetBytes } from "@/domain/asset";
import { normalizeStoredItem } from "@/domain/item";
import { normalizePinnedCollectionIds } from "@/domain/library-preferences";
import { coerceAsset } from "./assets";
import { getDb } from "./db";

export async function readBackupSnapshot() {
  const db = getDb();
  const [rawItems, tags, collections, rawAssets, videos, thumbnails, preferences, state, documents] = await db.transaction(
    "r",
    [db.items, db.tags, db.collections, db.assets, db.videoAssets, db.thumbnails, db.preferences, db.backupState, db.documentAssets],
    () => Promise.all([
      db.items.toArray(), db.tags.toArray(), db.collections.toArray(),
      db.assets.toArray(), db.videoAssets.toArray(), db.thumbnails.toArray(),
      db.preferences.get("library"), db.backupState.get("library"), db.documentAssets.toArray(),
    ]),
  );

  // Hash captured bytes after the transaction, without backfilling live rows.
  const assets = await Promise.all(rawAssets.map(async (row) => {
    const asset = coerceAsset(row);
    return asset.contentHash ? asset : {
      ...asset,
      contentHash: await hashAssetBytes(asset.bytes),
    };
  }));

  return {
    revision: state?.revision ?? "initial",
    items: rawItems.map((item) => normalizeStoredItem(item)),
    tags, collections, assets, videos, thumbnails, documents,
    preferences: {
      ...(preferences?.keyboardShortcuts ? { keyboardShortcuts: preferences.keyboardShortcuts } : {}),
      pinnedCollectionIds: normalizePinnedCollectionIds(
        preferences?.pinnedCollectionIds, collections.map((collection) => collection.id),
      ),
    },
  };
}

export type BackupSnapshot = Awaited<ReturnType<typeof readBackupSnapshot>>;

/**
 * A copy of the snapshot without links to deleted tags and collections, videos no item uses, and
 * thumbnails whose original is gone. Items in Trash count as using their media. The library keeps its rows.
 */
export function withoutDanglingReferences(snapshot: BackupSnapshot): BackupSnapshot {
  const tagIds = new Set(snapshot.tags.map((tag) => tag.id));
  const collectionIds = new Set(snapshot.collections.map((collection) => collection.id));
  const usedVideoIds = new Set(snapshot.items.flatMap((item) => item.type === "video" ? [item.assetId] : []));
  const videos = snapshot.videos.filter((video) => usedVideoIds.has(video.id));
  const originalIds = new Set([...snapshot.assets, ...videos].map((original) => original.id));
  return {
    ...snapshot,
    items: snapshot.items.map((item) => ({
      ...item,
      tagIds: item.tagIds.filter((id) => tagIds.has(id)),
      collectionIds: item.collectionIds.filter((id) => collectionIds.has(id)),
    })),
    videos,
    thumbnails: snapshot.thumbnails.filter((thumbnail) => originalIds.has(thumbnail.assetId)),
  };
}
