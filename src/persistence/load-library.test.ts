import { afterEach, expect, test, vi } from "vitest";
import { countItemReads } from "../../test-support/count-item-reads";
import { buildLink } from "@/domain/link";
import { buildNote } from "@/domain/note";
import type { Item } from "@/domain/item";
import { getDb } from "./db";
import { listItems, listItemsWithTrash, listTrashedItems } from "./items";

afterEach(() => { vi.restoreAllMocks(); });

/** Items that often share a creation or deletion time, with IDs whose order differs between byte and language sorting. */
function mixedItems(count: number): Item[] {
  return Array.from({ length: count }, (_, index) => {
    const id = `${["a", "B", "é", "Z", "10", "9"][index % 6]}-${(index * 37) % count}`;
    const now = 100 + (index * 7) % 40;
    const item = index % 3 ? buildNote({ content: `Note ${index}` }, { id, now }) : buildLink({ url: `https://site-${index}.example` }, { id, now });
    return index % 5 === 0 ? { ...item, deletedAt: 1_000 + index % 7 } : item;
  });
}

test("one read gives active items and Trash in the order of the separate lists", async () => {
  await getDb().items.bulkAdd(mixedItems(500));
  const [active, trashed] = [await listItems(), await listTrashedItems()];
  expect([active.length, trashed.length]).toEqual([400, 100]);

  const reads = countItemReads();
  expect(await listItemsWithTrash()).toEqual({ active, trashed });
  expect(reads.count).toBe(1);
});

test("rows a separate list leaves out or fills in are treated the same", async () => {
  const base = { type: "note", content: "Old row", updatedAt: 1 };
  await getDb().items.bulkAdd([
    { ...base, id: "no-org", createdAt: 5 },
    { ...base, id: "no-time" },
    { ...base, id: "no-time-trashed", deletedAt: 3 },
    { ...base, id: "text-time", createdAt: "2020" },
  ] as unknown as Item[]);
  expect(await listItemsWithTrash()).toEqual({ active: await listItems(), trashed: await listTrashedItems() });
  expect((await listItemsWithTrash()).active.map((item) => item.id)).toEqual(["text-time", "no-org"]);
});
