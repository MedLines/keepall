import type Dexie from "dexie";
import type { DBCoreMutateRequest, DBCoreTable, DBCoreTransaction } from "dexie";
import { normalizeItem } from "@/domain/item";
import { normalizeLinkUrl, type LinkItem } from "@/domain/link";
import type { KeepallDB } from "./db";

/**
 * `linkUrlKeys` holds `{ id, urlKey }` for every link in `items`: the item's id and `normalizeLinkUrl(url)`, so
 * "is this page saved?" reads only the matching rows instead of every link. It is derived data: device-local,
 * outside backups and exports, rebuilt from `items` after a restore.
 *
 * The rows are small, so keeping them costs little. Libraries saved before the table existed fill it after the
 * database opens, a chunk at a time (`backfillLinkUrlKeys`); until that finishes, lookups scan every link. Libraries
 * whose keys follow an older `normalizeLinkUrl` rule go through the same steps again.
 */
export const LINK_URL_KEYS_TABLE = "linkUrlKeys";

export type LinkUrlKeyRow = { id: string; urlKey: string };

/**
 * The `normalizeLinkUrl` rule the stored keys follow. Raise it when that rule changes: any other version in the state
 * row counts as "not complete". 1 (never written) left ports out; 2 keeps a port that is not the scheme's default.
 */
export const LINK_URL_KEY_VERSION = 2;

/** Backfill progress. Its id is a number, so it never collides with an item's string id. */
export type LinkUrlKeyBackfillState = { id: typeof BACKFILL_STATE_ID; after?: string; complete: boolean; version?: number };
export const BACKFILL_STATE_ID = 0;

const BACKFILL_CHUNK_SIZE = 250;
const BACKFILL_START_DELAY_MS = 500;

function urlKeyOf(value: unknown): string | null {
  const item = value as Partial<LinkItem> | null;
  // A malformed row gets no key rather than failing the write or the backfill.
  return item?.type === "link" && typeof item.url === "string" ? normalizeLinkUrl(item.url) : null;
}

/** The key writes for `values` written to `items`: a key for each link, none for anything else. */
function keyWrites(trans: DBCoreTransaction, values: readonly unknown[], failed: (index: number) => boolean): DBCoreMutateRequest[] {
  const put: LinkUrlKeyRow[] = [];
  const remove: string[] = [];
  values.forEach((value, index) => {
    if (failed(index)) return;
    const id = (value as { id: string }).id;
    const urlKey = urlKeyOf(value);
    if (urlKey) put.push({ id, urlKey });
    else remove.push(id);
  });
  return [{ type: "put", trans, values: put }, { type: "delete", trans, keys: remove }];
}

// Promise chains rather than async/await: Dexie keeps its transaction zone through `.then`, and a native await
// inside a middleware can lose it for the middleware above (trackBackupRevision).
function runAll<T>(keys: DBCoreTable, requests: DBCoreMutateRequest[], value: T): Promise<T> {
  return requests.reduce<Promise<unknown>>((previous, request) => previous.then(() => {
    if ((request.type === "put" && !request.values.length) || (request.type === "delete" && !request.keys.length)) return;
    return keys.mutate(request).then((result) => {
      if (!result.numFailures) return;
      request.trans.abort();
      throw Object.values(result.failures)[0];
    });
  }), Promise.resolve()).then(() => value);
}

/**
 * Keep `linkUrlKeys` right on every write to `items`, in the same transaction: add, put, bulk writes, `update`,
 * `upsert`, `modify`, deletes, `clear` and restores. Every readwrite transaction on `items` also opens
 * `linkUrlKeys`, the way `trackBackupRevision` adds `backupState`.
 */
export function maintainLinkUrlKeys(db: Dexie) {
  db.use({
    // Below Dexie's hooks middleware (level 2), so the key writes go straight to IndexedDB in the caller's transaction.
    stack: "dbcore", name: "keepall-link-url-keys", level: 1,
    create(core) {
      if (!core.schema.tables.some((table) => table.name === LINK_URL_KEYS_TABLE)) return core;
      const keys = core.table(LINK_URL_KEYS_TABLE);
      return {
        ...core,
        transaction(stores, mode, options) {
          const tracked = mode === "readwrite" && stores.includes("items");
          return core.transaction(tracked ? [...new Set([...stores, LINK_URL_KEYS_TABLE])] : stores, mode, options);
        },
        table(name) {
          const table = core.table(name);
          if (name !== "items") return table;
          return {
            ...table,
            mutate(request) {
              const { trans } = request;
              if (request.type === "deleteRange") {
                // Collect the ids before they are gone; `clear()` and unfiltered range deletes arrive here.
                return table.query({ trans, values: false, query: { index: table.schema.primaryKey, range: request.range } })
                  .then(({ result: ids }) => table.mutate(request)
                    .then((result) => runAll(keys, [{ type: "delete", trans, keys: ids }], result)));
              }
              return table.mutate(request).then((result) => runAll(keys, request.type === "delete"
                ? [{ type: "delete", trans, keys: request.keys.filter((_, index) => !(index in result.failures)) }]
                : keyWrites(trans, request.values, (index) => index in result.failures), result));
            },
          };
        },
      };
    },
  });
}

/** Mark a freshly created database complete: it has no links from before the table. */
export function markLinkUrlKeysCompleteOnCreate(db: Dexie) {
  db.on("populate", (tx) => {
    void tx.table(LINK_URL_KEYS_TABLE).put({ id: BACKFILL_STATE_ID, complete: true, version: LINK_URL_KEY_VERSION } satisfies LinkUrlKeyBackfillState);
  });
}

/** The stored progress, or undefined when it describes keys written under another rule. */
async function currentBackfillState(db: KeepallDB) {
  const state = await db.linkUrlKeys.get(BACKFILL_STATE_ID) as LinkUrlKeyBackfillState | undefined;
  return state?.version === LINK_URL_KEY_VERSION ? state : undefined;
}

/**
 * Fill `linkUrlKeys` for links saved before it existed or keyed under an older rule. Each chunk reads the next items
 * by id and writes their keys in one transaction, then yields, so the library stays usable. Progress is stored, so a
 * closed tab resumes where it stopped. Items past the cursor that already have the right key are written again, which
 * is harmless.
 *
 * Two tabs share the stored progress. A tab still on the release before key versions can overwrite it without a
 * version while its own backfill runs; this run then continues from its own last chunk, so the two never send each
 * other back to the start, and it rewrites whatever the old tab keyed further on.
 */
export async function backfillLinkUrlKeys(db: KeepallDB, { chunkSize = BACKFILL_CHUNK_SIZE, signal }: { chunkSize?: number; signal?: AbortSignal } = {}) {
  const { items, linkUrlKeys: keys } = db;
  let ownAfter: string | undefined;
  for (;;) {
    if (signal?.aborted || !db.isOpen()) return false;
    const { complete, after } = await db.transaction("rw", items, keys, async () => {
      const state = await currentBackfillState(db);
      if (state?.complete) return { complete: true };
      const from = state ? state.after : ownAfter;
      const rows = await (from === undefined ? items.orderBy(":id") : items.where(":id").above(from)).limit(chunkSize).toArray();
      const found = rows.flatMap((row) => {
        const urlKey = urlKeyOf(row);
        return urlKey ? [{ id: row.id, urlKey }] : [];
      });
      if (found.length) await keys.bulkPut(found);
      const done = rows.length < chunkSize;
      const last = rows.at(-1)?.id ?? from;
      await keys.put({ id: BACKFILL_STATE_ID, after: last, complete: done, version: LINK_URL_KEY_VERSION });
      return { complete: done, after: last };
    });
    if (complete) return true;
    ownAfter = after;
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

/** Start the backfill shortly after the database opens, outside the open itself, and after every reopen. */
export function backfillLinkUrlKeysAfterOpen(db: KeepallDB) {
  db.on("ready", () => {
    if (typeof window === "undefined") return;
    setTimeout(() => {
      if (!db.isOpen()) return;
      // Closing or deleting the database stops the run mid-chunk; the next open resumes it.
      backfillLinkUrlKeys(db).catch(() => {});
    }, BACKFILL_START_DELAY_MS);
  }, true);
}

async function scanLinks(db: KeepallDB, normalizedUrl: string, accept: (link: LinkItem) => boolean) {
  const rows = await db.items.where("type").equals("link").toArray();
  for (const row of rows) {
    const item = normalizeItem(row);
    if (item.type === "link" && item.deletedAt === undefined && normalizeLinkUrl(item.url) === normalizedUrl && accept(item)) return item;
  }
  return null;
}

/**
 * The stored keys that can belong to a link with this normalized URL. A tab still on the release that left ports out
 * keeps writing such keys, also after the backfill, so an address with a port is looked up both ways. The caller
 * compares each link's own URL, so the extra key never adds a wrong match.
 */
function storedKeysFor(normalizedUrl: string): string[] {
  const portless = normalizedUrl.replace(/^(https?:\/\/(?:\[[^\]]*\]|[^/:]*)):\d+/, "$1");
  return portless === normalizedUrl ? [normalizedUrl] : [normalizedUrl, portless];
}

/**
 * The first link outside Trash whose normalized URL is `normalizedUrl`, in id order like a scan of the type index.
 * Reads `linkUrlKeys` once the backfill is complete and scans every link before that. Inside a transaction, the
 * transaction must include `linkUrlKeys`.
 */
export async function findActiveLinkByUrlKey(
  db: KeepallDB,
  normalizedUrl: string,
  accept: (link: LinkItem) => boolean = () => true,
): Promise<LinkItem | null> {
  const state = await currentBackfillState(db);
  if (!state?.complete) return scanLinks(db, normalizedUrl, accept);
  const ids = await db.linkUrlKeys.where("urlKey").anyOf(storedKeysFor(normalizedUrl)).primaryKeys() as string[];
  const rows = await db.items.bulkGet(ids.sort());
  for (const row of rows) {
    if (!row) continue;
    const item = normalizeItem(row);
    if (item.type === "link" && item.deletedAt === undefined && normalizeLinkUrl(item.url) === normalizedUrl && accept(item)) return item;
  }
  return null;
}
