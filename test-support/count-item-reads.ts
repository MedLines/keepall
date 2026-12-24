import { vi } from "vitest";

/** Counts reads of many rows from the items table; reading one item by its ID is not counted. */
export function countItemReads() {
  let reads = 0;
  const count = (source: IDBObjectStore | IDBIndex) => {
    if (("objectStore" in source ? source.objectStore : source).name === "items") reads += 1;
  };
  for (const prototype of [IDBObjectStore.prototype, IDBIndex.prototype]) {
    const { getAll, openCursor } = prototype;
    vi.spyOn(prototype, "getAll").mockImplementation(function (this: IDBObjectStore | IDBIndex, ...args) {
      count(this);
      return getAll.apply(this, args);
    });
    vi.spyOn(prototype, "openCursor").mockImplementation(function (this: IDBObjectStore | IDBIndex, ...args) {
      count(this);
      return openCursor.apply(this, args);
    });
  }
  return { get count() { return reads; }, reset() { reads = 0; } };
}
