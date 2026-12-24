import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Collection } from "@/domain/collection";
import { normalizeItem, type Item } from "@/domain/item";
import { parseLibraryViewState } from "@/domain/library-view";
import type { Tag } from "@/domain/tag";
import { exportKeepallBackup, importKeepallBackupReplace } from "@/persistence/backup";
import { getDb } from "@/persistence/db";
import { createNote, listItems, listTrashedItems, saveLinkPreviewResult } from "@/persistence/items";
import * as previewLayouts from "@/persistence/preview-layouts";
import { countItemReads } from "../../test-support/count-item-reads";
import { mockNavigation } from "../../vitest.setup";
import { dispatchEnrichItemsChanged, ITEMS_CHANGED_EVENT } from "./items-events";
import { Library } from "./library";
import { buildLibraryBrowseIndexes, filterAndSortLibraryItems } from "./library-browse-index";
import { countSidebarItems } from "./library-sidebar-counts";

// How much work the library does for one change, on the real (fake-indexeddb) store.

// jsdom has no layout, so the grid is a plain list of IDs.
vi.mock("./library-masonry", () => ({
  LibraryMasonry: ({ items, renderItem }: { items: Item[]; renderItem: (item: Item) => ReactNode }) => (
    items.length > 40 ? <ul>{items.map((item) => <li key={item.id} data-item-id={item.id} />)}</ul> : <ul>{items.map((item) => renderItem(item))}</ul>
  ),
}));
vi.mock("./library-browse-index", async (importOriginal) => {
  const original = await importOriginal<typeof import("./library-browse-index")>();
  return { ...original, filterAndSortLibraryItems: vi.fn(original.filterAndSortLibraryItems) };
});

const passes = vi.mocked(filterAndSortLibraryItems);

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  passes.mockClear();
});

const TAGS: Tag[] = [{ id: "t1", name: "design", createdAt: 1 }, { id: "t2", name: "reading", createdAt: 2 }];
const COLLECTIONS: Collection[] = [
  { id: "c1", name: "Pictures", createdAt: 1, pinnedItemIds: ["mixed-120", "mixed-3", "mixed-240"] },
  { id: "c2", name: "Notes", createdAt: 2, pinnedItemIds: [] },
];

/** Items of every type; many share a creation or deletion time, so ties between them show. */
function mixedItems(count: number): Item[] {
  return Array.from({ length: count }, (_, index) => {
    const base = {
      id: `mixed-${index}`, createdAt: 1_000 + (index * 7) % 90, updatedAt: 5_000,
      tagIds: index % 4 === 0 ? ["t1"] : index % 6 === 0 ? ["t1", "t2"] : [],
      collectionIds: index % 3 === 0 ? ["c1"] : index % 5 === 0 ? ["c2"] : [],
      ...(index % 8 === 7 ? { deletedAt: 9_000 + index % 5 } : {}),
    };
    const words = index % 2 ? "garden plan" : "city garden";
    const shapes = [
      { type: "note", title: `Note ${index}`, content: `${words} ${index}` },
      { type: "link", title: `Link ${index} ${words}`, description: "", url: `https://site-${index}.example`, previewStatus: "ready", previewRetry: "none" },
      { type: "image", title: index % 2 ? words : "", assetIds: [`asset-${index}`], caption: words, sourceUrl: "" },
      { type: "video", title: `Video ${index}`, assetId: `video-${index}`, sourceFileName: "clip.mp4", mimeType: "video/mp4", noteContent: words },
      { type: "document", format: index % 2 ? "pdf" : "markdown", title: `Document ${index} ${words}`, sourceFileName: "file.md", assetId: `doc-${index}`, noteContent: "" },
    ];
    return normalizeItem({ ...base, ...shapes[index % shapes.length] } as unknown as Item);
  });
}

async function store(items: Item[]) {
  const db = getDb();
  await db.transaction("rw", db.items, db.tags, db.collections, async () => {
    await db.tags.bulkPut(TAGS);
    await db.collections.bulkPut(COLLECTIONS);
    await db.items.bulkPut(items);
  });
}

const settle = (ms = 350) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));
const search = () => screen.getByRole("searchbox", { name: "Search" });
const shownIds = () => Array.from(document.querySelectorAll("[data-item-id]"), (node) => node.getAttribute("data-item-id"));

async function openLibrary(href = "/") {
  mockNavigation.push(href);
  render(<Library />);
  await waitFor(() => expect(shownIds().length).toBeGreaterThan(0));
  await settle(50);
}

describe("filter passes", () => {
  const notes = () => mixedItems(30).filter((item) => item.type !== "document");

  test("a search keystroke without a type filter filters the library once", async () => {
    await store(notes());
    await openLibrary();
    passes.mockClear();
    fireEvent.change(search(), { target: { value: "garden" } });
    expect(passes).toHaveBeenCalledTimes(1);
  });

  test("a search keystroke with a type filter counts the other types in one more pass", async () => {
    await store(notes());
    await openLibrary("/?type=note");
    passes.mockClear();
    fireEvent.change(search(), { target: { value: "garden" } });
    expect(passes).toHaveBeenCalledTimes(2);
  });
});

describe("results on 500 mixed items", () => {
  const views = ["", "q=garden", "q=garden&sort=relevance", "sort=oldest", "type=note", "type=image,link&q=city", "collection=c1", "collection=c1&sort=oldest&q=garden",
    "tag=t1", "tag=t2&type=note", "unsorted=1", "trash=1", "trash=1&q=garden", "trash=1&type=link&sort=oldest"];

  test.each(views)("order, item count and type counts for /?%s", async (query) => {
    await store(mixedItems(500));
    await openLibrary(`/?${query}`);
    // Files are searched in a worker, which jsdom doesn't have; every other type is compared.
    const view = parseLibraryViewState(new URLSearchParams(query));
    const pool = view.trash ? await listTrashedItems() : await listItems();
    const results = (type: typeof view.type) => filterAndSortLibraryItems(
      pool, TAGS, { ...view, type }, new Map(COLLECTIONS.map((entry) => [entry.id, entry])), buildLibraryBrowseIndexes(pool),
    );
    const expected = results(view.type);
    expect(expected.length).toBeGreaterThan(5);
    await waitFor(() => expect(shownIds()).toEqual(expected.map((item) => item.id)));
    const counts = countSidebarItems(results(null));
    fireEvent.click(screen.getByRole("combobox", { name: /^Filter by type/ }));
    const options = screen.getByRole("listbox", { name: "Filter by type" });
    const { byType } = counts;
    expect(within(options).getAllByRole("option").map((option) => option.textContent)).toEqual([
      `All types${counts.all}`, `Images${byType.image}`, `Videos${byType.video}`, `Links${byType.link}`,
      // Text files count as notes too.
      `Notes${byType.note + byType.document - counts.pdfDocuments}`, `Documents${byType.document}`,
    ]);
  });
});

describe("returning to the tab", () => {
  const notes = () => mixedItems(12).filter((item) => item.type === "note" && item.deletedAt === undefined);
  const focus = async () => { fireEvent.focus(window); fireEvent(document, new Event("visibilitychange")); await settle(); };
  let reads: ReturnType<typeof countItemReads>;
  async function open(items = notes()) {
    await store(items);
    reads = countItemReads();
    await openLibrary();
    reads.reset();
  }
  afterEach(() => { vi.restoreAllMocks(); });

  test("the first load reads the items table once, beside the search for link previews to retry", async () => {
    await store(notes());
    reads = countItemReads();
    await openLibrary();
    expect(reads.count).toBe(2);
  });

  test("reads no items when nothing changed, and still looks after preview sizes", async () => {
    await open();
    const load = vi.spyOn(previewLayouts, "loadPreviewLayouts");
    const backfill = vi.spyOn(previewLayouts, "backfillPreviewLayouts");
    await focus();
    await focus();
    expect(reads.count).toBe(0);
    expect(load).toHaveBeenCalledTimes(2);
    expect(backfill).toHaveBeenCalledTimes(2);
  });

  test("shows what another tab wrote", async () => {
    await open();
    // A second copy of the app's modules has its own connection, as another tab does.
    vi.resetModules();
    const otherTab = { ...await import("@/persistence/items"), ...await import("@/persistence/db") };
    expect(otherTab.getDb()).not.toBe(getDb());
    await otherTab.createNote({ title: "From another tab", content: "New" });
    otherTab.getDb().close();
    reads.reset();
    await focus();
    expect(screen.getByRole("listitem", { name: "From another tab" })).toBeInTheDocument();
    expect(reads.count).toBe(1);
    await focus();
    expect(reads.count).toBe(1);
  });

  test("shows a restored library", async () => {
    await open();
    const backup = await exportKeepallBackup();
    await importKeepallBackupReplace({ ...backup, items: backup.items.slice(0, 1) });
    reads.reset();
    await focus();
    expect(shownIds()).toEqual([backup.items[0].id]);
  });

  test("a change event always reads, also when a focus follows within the same moment", async () => {
    await open();
    act(() => { window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT)); });
    fireEvent.focus(window);
    await settle();
    expect(reads.count).toBe(1);
  });

  test("keeps reading while the database has no revision yet", async () => {
    await open();
    await getDb().backupState.clear();
    await focus();
    reads.reset();
    await focus();
    await focus();
    expect(reads.count).toBe(2);
  });

  test("reads when the revision can't be read", async () => {
    await open();
    vi.spyOn(getDb().backupState, "get").mockRejectedValueOnce(new Error("Storage is busy"));
    await focus();
    expect(reads.count).toBe(1);
  });

  test("a load that failed doesn't count as having shown its revision", async () => {
    await open();
    await createNote({ title: "Saved while reads failed", content: "New" });
    reads.reset();
    vi.spyOn(getDb().items, "toArray").mockRejectedValueOnce(new Error("Storage is busy"));
    act(() => { window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT)); });
    await settle();
    expect(screen.queryByRole("listitem", { name: "Saved while reads failed" })).toBeNull();
    await focus();
    expect(screen.getByRole("listitem", { name: "Saved while reads failed" })).toBeInTheDocument();
  });

  test("a first load that failed is tried again", async () => {
    await store(notes());
    vi.spyOn(getDb().items, "toArray").mockRejectedValueOnce(new Error("Storage is busy"));
    mockNavigation.push("/");
    render(<Library />);
    await settle();
    expect(shownIds()).toEqual([]);
    await focus();
    expect(shownIds().length).toBeGreaterThan(0);
  });

  test("reads once more after the list on screen was changed without a full load", async () => {
    const link = mixedItems(12).find((item) => item.type === "link")!;
    await open([...notes(), link]);
    if (link.type !== "link") throw new Error("Expected a link");
    await saveLinkPreviewResult(link.id, { status: "ready", title: "Fetched", description: "", imageUrl: "" }, link.url);
    act(() => dispatchEnrichItemsChanged(link.id));
    await focus();
    reads.reset();
    await focus();
    expect(reads.count).toBe(0);
  });
});
