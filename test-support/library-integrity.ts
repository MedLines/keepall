import { expect } from "vitest";
import { articleAssetIds } from "@/domain/article";
import type { Item } from "@/domain/item";
import { linkScreenshotAssetIds } from "@/domain/link-screenshot";
import { noteImageAssetIds } from "@/domain/note";
import { getDb } from "@/persistence/db";

function imageAssetIds(item: Item): string[] {
  if (item.type === "image") return [...item.assetIds, ...(item.analysis ?? []).map((entry) => entry.assetId)];
  if (item.type === "note") return noteImageAssetIds(item.content);
  if (item.type !== "link") return [];
  return [item.previewAssetId, item.coverAssetId, ...linkScreenshotAssetIds(item), ...articleAssetIds(item.article)]
    .filter((id): id is string => Boolean(id));
}

/** Every reference has its row, and every stored file belongs to an item, in Trash or not. */
export async function expectNoDanglingOrOrphanedRows() {
  const db = getDb();
  const items = await db.items.toArray();
  const collections = await db.collections.toArray();
  const used = {
    images: items.flatMap(imageAssetIds),
    videos: items.flatMap((item) => item.type === "video" ? [item.assetId] : []),
    documents: items.flatMap((item) => item.type === "document" ? [item.assetId] : []),
    tags: items.flatMap((item) => item.tagIds),
    collections: [...items.flatMap((item) => item.collectionIds), ...(await db.preferences.get("library"))?.pinnedCollectionIds ?? []],
    pinnedItems: collections.flatMap((collection) => collection.pinnedItemIds),
  };
  const stored = {
    images: await db.assets.toCollection().primaryKeys(),
    videos: await db.videoAssets.toCollection().primaryKeys(),
    documents: await db.documentAssets.toCollection().primaryKeys(),
    tags: await db.tags.toCollection().primaryKeys(),
    collections: collections.map((collection) => collection.id),
    pinnedItems: items.map((item) => item.id),
  };
  const missing = (wanted: string[], held: string[]) => [...new Set(wanted)].filter((id) => !held.includes(id));
  expect(Object.fromEntries(Object.entries(used).map(([kind, ids]) => [kind, missing(ids, stored[kind as keyof typeof stored])])),
    "references without a row").toEqual({ images: [], videos: [], documents: [], tags: [], collections: [], pinnedItems: [] });
  expect({
    images: missing(stored.images, used.images),
    videos: missing(stored.videos, used.videos),
    documents: missing(stored.documents, used.documents),
    thumbnails: missing(await db.thumbnails.toCollection().primaryKeys(), [...stored.images, ...stored.videos]),
  }, "stored files no item uses").toEqual({ images: [], videos: [], documents: [], thumbnails: [] });
  expect(items.filter((item) => item.type === "image" && !item.assetIds.length), "image items without an image").toEqual([]);
}
