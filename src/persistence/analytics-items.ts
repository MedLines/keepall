import type { NewItemSummary } from "@/domain/product-analytics";
import { isSampleItemId } from "@/domain/sample-items";
import { getDb } from "./db";

/**
 * Items created after `since` and not in Trash, oldest first: id, type and time only, for counting saves.
 * Sample items are not saves and are left out, here and in the counts below.
 */
export async function listItemsCreatedAfter(since: number): Promise<NewItemSummary[]> {
  const rows = await getDb().items.where("createdAt").above(since).toArray();
  return rows
    .filter((row) => row.deletedAt === undefined && !isSampleItemId(row.id))
    .map((row) => ({ id: row.id, type: row.type, createdAt: row.createdAt }))
    .sort((a, b) => a.createdAt - b.createdAt);
}

export async function countActiveItems(): Promise<number> {
  return getDb().items.filter((row) => row.deletedAt === undefined && !isSampleItemId(row.id)).count();
}

/** Ids of items an agent created after `since`, from the agent change log. */
export async function listAgentCreatedItemIds(since: number): Promise<Set<string>> {
  const entries = await getDb().agentChanges.where("createdAt").above(since).toArray();
  const ids = new Set<string>();
  for (const entry of entries) {
    for (const record of entry.records) {
      if (record.table === "items" && record.before === null) ids.add(record.id);
    }
  }
  return ids;
}

export type LibrarySummary = {
  items: number;
  /** Items in at least one collection or with at least one tag. */
  organisedItems: number;
  collections: number;
  tags: number;
  backupFolderOn: boolean;
  agentsConnected: number;
};

/** Counts only, for the once-a-day library_summary event. */
export async function readLibrarySummary(): Promise<LibrarySummary> {
  const db = getDb();
  let items = 0;
  let organisedItems = 0;
  await db.items.each((row) => {
    if (row.deletedAt !== undefined || isSampleItemId(row.id)) return;
    items += 1;
    // Rows from older versions can lack these arrays until normalizeItem runs.
    if ((row.collectionIds ?? []).length > 0 || (row.tagIds ?? []).length > 0) organisedItems += 1;
  });
  const [collections, tags, backup, agentsConnected] = await Promise.all([
    db.collections.count(),
    db.tags.count(),
    db.backupSettings.get("folder"),
    db.agentPairings.count(),
  ]);
  return { items, organisedItems, collections, tags, backupFolderOn: backup?.enabled === true, agentsConnected };
}
