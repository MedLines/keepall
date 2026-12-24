import type Dexie from "dexie";
import type { DBCoreTable, DBCoreTransaction } from "dexie";
import type { DocumentAsset } from "@/domain/document";
import type { Item } from "@/domain/item";
import { DROPPED_LIST, historyAfterSave, isPutBack, KEPT_LIST, lacksList, PARTIAL_LIST, writtenTextOf, type WithTextHistory } from "@/domain/text-history";

type StoredItem = WithTextHistory<Item>;

type Files = { before?: string; after?: string };

const mergeList = (item: StoredItem) => item.earlierTexts?.length ? item.earlierTexts : undefined;

/** The row to store: `next` with the stored row's list, its own list and what this write replaces or puts back. */
function withHistory(previous: StoredItem | undefined, next: StoredItem, files: Files | undefined): StoredItem {
  if (!previous) return next;
  const [before, after] = [writtenTextOf(previous), writtenTextOf(next)];
  let earlierTexts = previous.earlierTexts ?? [];
  // Saved last by a release without lists: what that release replaced or put back is unknown.
  const unknownPast = lacksList(previous);
  if (before !== after || files || mergeList(next)) {
    earlierTexts = historyAfterSave(unknownPast && !mergeList(next) ? PARTIAL_LIST : previous.earlierTexts, mergeList(next), { text: before, file: files?.before }, { text: after, file: files?.after });
    if (!earlierTexts.length) earlierTexts = mergeList(next) ?? previous.earlierTexts ?? [];
  }
  // An item from a release without lists has none either, and those are merged with more care. Until its text is
  // edited here, it stays one of those.
  if (!mergeList(next) && next.updatedAt !== previous.updatedAt && next.updatedAt !== next.createdAt && lacksList({ ...next, earlierTexts })) earlierTexts = [...unknownPast ? DROPPED_LIST : KEPT_LIST];
  return earlierTexts.length ? { ...next, earlierTexts } : next;
}

/**
 * Content hashes of the files before and after these document writes, by position. Read only when a file changes or
 * its record in the list may, because a file can be large.
 */
function filesOf(files: DBCoreTable, trans: DBCoreTransaction, previous: readonly (StoredItem | undefined)[], values: readonly StoredItem[]) {
  const wanted = values.flatMap((next, index) => {
    const before = previous[index];
    if (before?.type !== "document" || next.type !== "document") return [];
    const recorded = [...before.earlierTexts ?? [], ...next.earlierTexts ?? []].some(isPutBack);
    return before.assetId !== next.assetId || recorded ? [{ index, ids: [before.assetId, next.assetId] }] : [];
  });
  if (!wanted.length) return Promise.resolve(new Map<number, Files>());
  return files.getMany({ trans, keys: wanted.flatMap(({ ids }) => ids) }).then((rows: (DocumentAsset | undefined)[]) =>
    new Map(wanted.map(({ index }, at) => [index, { before: rows[at * 2]?.contentHash, after: rows[at * 2 + 1]?.contentHash }] as const)));
}

/**
 * Keeps each item's list of earlier texts on every write to `items`, in the same transaction, so no save, Undo, agent,
 * extension or merge can skip it or shorten the list by writing an older copy of the row. A document's file counts as
 * a text, so a write that can replace one also opens `documentAssets`.
 *
 * Promise chains rather than async/await, for the reason given in link-url-key.ts.
 */
export function keepTextHistory(db: Dexie) {
  db.use({
    stack: "dbcore", name: "keepall-text-history",
    create(core) {
      if (!core.schema.tables.some((table) => table.name === "documentAssets")) return core;
      const files = core.table("documentAssets");
      return {
        ...core,
        transaction(stores, mode, options) {
          const tracked = mode === "readwrite" && stores.includes("items");
          return core.transaction(tracked ? [...new Set([...stores, "documentAssets"])] : stores, mode, options);
        },
        table(name) {
          const table = core.table(name);
          if (name !== "items") return table;
          return {
            ...table,
            mutate(request) {
              if (request.type !== "put") return table.mutate(request);
              const { trans } = request;
              const values = request.values as StoredItem[];
              return table.getMany({ trans, keys: values.map((value) => value.id) }).then((previous: (StoredItem | undefined)[]) =>
                filesOf(files, trans, previous, values).then((written) =>
                  table.mutate({ ...request, values: values.map((value, index) => withHistory(previous[index], value, written.get(index))) })));
            },
          };
        },
      };
    },
  });
}
