import type { NewItemSummary } from "@/domain/product-analytics";
import { getDb } from "./db";

/** Items created after `since` and not in Trash, oldest first: type and time only, for counting saves. */
export async function listItemsCreatedAfter(since: number): Promise<NewItemSummary[]> {
  const rows = await getDb().items.where("createdAt").above(since).toArray();
  return rows
    .filter((row) => row.deletedAt === undefined)
    .map((row) => ({ type: row.type, createdAt: row.createdAt }))
    .sort((a, b) => a.createdAt - b.createdAt);
}

export async function countActiveItems(): Promise<number> {
  return getDb().items.filter((row) => row.deletedAt === undefined).count();
}
