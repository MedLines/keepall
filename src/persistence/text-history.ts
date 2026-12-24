import type Dexie from "dexie";
import type { DBCoreTable, DBCoreTransaction } from "dexie";
import type { DocumentAsset } from "@/domain/document";
import type { Item } from "@/domain/item";
import { fileEntry, joinHistories, replacedEntries, TEXT_HISTORY_LIMIT, writtenTextOf, type WithTextHistory } from "@/domain/text-history";

type StoredItem = WithTextHistory<Item>;

/** The row to store: `next` with the stored row's list, its own list and what this write replaces. */
function withHistory(previous: StoredItem | undefined, next: StoredItem, replacedFile: string | undefined): StoredItem {
  if (!previous) return next;
  const replaced = [
    ...(replacedFile === undefined ? [] : [fileEntry(replacedFile)]),
    ...replacedEntries(writtenTextOf(previous), writtenTextOf(next)),
  ];
  if (!previous.earlierTexts?.length && !replaced.length) return next;
  const history = joinHistories(previous.earlierTexts, next.earlierTexts).filter((entry) => !replaced.includes(entry));
  return { ...next, earlierTexts: [...history, ...replaced].slice(-TEXT_HISTORY_LIMIT) };
}

/** Content hashes of the files that these document writes replace, by position. */
function replacedFiles(files: DBCoreTable, trans: DBCoreTransaction, previous: readonly (StoredItem | undefined)[], values: readonly StoredItem[]) {
  const changed = values.flatMap((next, index) => {
    const before = previous[index];
    return before?.type === "document" && next.type === "document" && before.assetId !== next.assetId ? [{ index, id: before.assetId }] : [];
  });
  if (!changed.length) return Promise.resolve(new Map<number, string>());
  return files.getMany({ trans, keys: changed.map(({ id }) => id) }).then((rows: (DocumentAsset | undefined)[]) =>
    new Map(rows.flatMap((row, at) => row ? [[changed[at].index, row.contentHash] as const] : [])));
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
                replacedFiles(files, trans, previous, values).then((replaced) =>
                  table.mutate({ ...request, values: values.map((value, index) => withHistory(previous[index], value, replaced.get(index))) })));
            },
          };
        },
      };
    },
  });
}
