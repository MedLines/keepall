import { vi } from "vitest";

/** Counts reads of many rows from the items table; reading one item by its ID is not counted. */
export function countItemReads() {
  let reads = 0;
  for (const prototype of [IDBObjectStore.prototype, IDBIndex.prototype]) {
    for (const method of ["getAll", "openCursor"] as const) {
      const original = prototype[method] as (...args: unknown[]) => IDBRequest;
      vi.spyOn(prototype, method as never).mockImplementation(function (this: IDBObjectStore | IDBIndex, ...args: unknown[]) {
        if (("objectStore" in this ? this.objectStore : this).name === "items") reads += 1;
        return original.apply(this, args);
      } as never);
    }
  }
  return { get count() { return reads; }, reset() { reads = 0; } };
}
