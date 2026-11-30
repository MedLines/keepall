import type Dexie from "dexie";
import type { Transaction } from "dexie";
import { normalizeItem, type Item } from "@/domain/item";
import { normalizeLinkUrl, type LinkItem } from "@/domain/link";

/**
 * Index on `items` holding `normalizeLinkUrl(url)` for link rows, so "is this page saved?" reads only the matching
 * rows instead of every link. The field exists only in IndexedDB: writes set it, reads strip it, so items, exports
 * and backups never carry it.
 */
export const LINK_URL_KEY = "urlKey";

type StoredItem = Item & { [LINK_URL_KEY]?: string };

function withUrlKey(value: StoredItem): StoredItem {
  const { [LINK_URL_KEY]: _stale, ...item } = value;
  const key = item.type === "link" && typeof item.url === "string" ? normalizeLinkUrl(item.url) : null;
  return key ? { ...item, [LINK_URL_KEY]: key } : item;
}

/** Keep the key right on every write path, including bulk writes, `update`, `modify` and restores. */
export function maintainLinkUrlKey(db: Dexie) {
  db.use({
    stack: "dbcore", name: "keepall-link-url-key",
    create(core) {
      return {
        ...core,
        table(name) {
          const table = core.table(name);
          if (name !== "items") return table;
          return {
            ...table,
            mutate(request) {
              if (request.type !== "add" && request.type !== "put") return table.mutate(request);
              return table.mutate({ ...request, values: request.values.map((value) => withUrlKey(value as StoredItem)) });
            },
          };
        },
      };
    },
  });
  db.table("items").hook("reading", (row: StoredItem | undefined) => {
    if (!row || !(LINK_URL_KEY in row)) return row;
    const { [LINK_URL_KEY]: _key, ...item } = row;
    return item;
  });
}

/** Version 16 upgrade: give every link saved before the index its key. */
export async function backfillLinkUrlKeys(tx: Transaction) {
  await tx.table("items").where("type").equals("link").modify((row: LinkItem & { [LINK_URL_KEY]?: string }) => {
    // A malformed row must not fail the upgrade: that would stop the whole library from opening.
    const key = typeof row.url === "string" ? normalizeLinkUrl(row.url) : null;
    if (key) row[LINK_URL_KEY] = key;
  });
}

/** The first link outside Trash whose normalized URL is `normalizedUrl`, read through the index. */
export async function findActiveLinkByUrlKey(
  db: Dexie,
  normalizedUrl: string,
  accept: (link: LinkItem) => boolean = () => true,
): Promise<LinkItem | null> {
  const rows = await db.table<Item>("items").where(LINK_URL_KEY).equals(normalizedUrl).toArray();
  for (const row of rows) {
    const item = normalizeItem(row);
    if (item.type === "link" && item.deletedAt === undefined && accept(item)) return item;
  }
  return null;
}
