import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { buildLink, LinkValidationError } from "@/domain/link";
import { buildImage } from "@/domain/image";
import { buildNote, NoteValidationError } from "@/domain/note";
import {
  clearCollectionsOnItems,
  clearCollectionOnItem,
  assignCollectionToItem,
  assignTagToItem,
  appendImageAssetsToItem,
  deleteItem,
  listItems,
  listTrashedItems,
  restoreItems,
  unassignTagFromItem,
  updateLink,
  updateNote,
} from "@/persistence/items";
import { createCollection, listCollections, renameCollection, deleteCollection, pinItemInCollection, unpinItemInCollection } from "@/persistence/collections";
import { createTag, deleteTag, listTags } from "@/persistence/tags";
import {
  getLibraryPreferences,
  movePinnedCollectionBefore,
  pinCollection,
  unpinCollection,
} from "@/persistence/library-preferences";
import { mockNavigation } from "../../vitest.setup";
import { enrichLinkPreview } from "./enrich-link-preview";
import { requestManualPreviewEnrich } from "./preview-enrich-coordinator";
import { ITEMS_CHANGED_EVENT } from "./items-events";
import { Library } from "./library";
import {
  encodeLibraryDragIds,
  LIBRARY_ITEM_DRAG_MIME,
} from "./library-drag";
import type { Item } from "@/domain/item";
import type { ReactNode } from "react";
import { isolate } from "@/i18n/bidi";

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(600);
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

// jsdom has no layout. Masonry measurement and windowing are covered in e2e.
vi.mock("./library-masonry", () => ({
  LibraryMasonry: ({ items, renderItem }: { items: Item[]; renderItem: (item: Item) => ReactNode }) => (
    <ul>{items.map(item => renderItem(item))}</ul>
  ),
}));

function pickTopMenu(menuLabel: string, optionLabel: string) {
  fireEvent.click(
    screen.getByRole("combobox", { name: new RegExp(`^${menuLabel}:`) }),
  );
  const option = screen.getByRole("option", {
    name: new RegExp(`^${optionLabel}`),
  });
  fireEvent.pointerDown(option, { pointerType: "mouse", button: 0 });
  fireEvent.click(option, { detail: 1 });
}

vi.mock("@/persistence/items", () => ({
  clearCollectionsOnItems: vi.fn(),
  clearCollectionOnItem: vi.fn(),
  listItems: vi.fn(),
  listTrashedItems: vi.fn(async () => []),
  restoreItem: vi.fn(),
  restoreItems: vi.fn(),
  permanentlyDeleteItem: vi.fn(),
  emptyTrash: vi.fn(),
  deleteItem: vi.fn(),
  updateNote: vi.fn(),
  updateLink: vi.fn(),
  updateImage: vi.fn(),
  appendImageAssetsToItem: vi.fn(),
  replaceImageAssetAtIndex: vi.fn(),
  assignTagToItem: vi.fn(),
  unassignTagFromItem: vi.fn(),
  assignCollectionToItem: vi.fn(),
}));

vi.mock("./enrich-link-preview", () => ({
  enrichLinkPreview: vi.fn(),
}));

vi.mock("./wake-link-preview-retries", () => ({
  wakeLinkPreviewRetries: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("./preview-enrich-coordinator", () => ({
  startPreviewWelcomeBatch: vi.fn().mockResolvedValue(undefined),
  resumePreviewWelcomeBatch: vi.fn().mockResolvedValue(undefined),
  subscribePreviewEnrichProgress: vi.fn(() => () => {}),
  subscribePreviewViewportBudgetCapped: vi.fn(() => () => {}),
  requestPreviewEnrichViewport: vi.fn(),
  requestManualPreviewEnrich: vi.fn().mockResolvedValue(undefined),
  clearPendingViewportPreviewEnrich: vi.fn(),
  pausePreviewEnrichForNavigation: vi.fn(),
  setViewportPreviewEnrichEnabled: vi.fn(),
}));

vi.mock("@/persistence/tags", () => ({
  listTags: vi.fn(),
  createTag: vi.fn(),
  deleteTag: vi.fn(),
}));

vi.mock("@/persistence/collections", () => ({
  listCollections: vi.fn(),
  createCollection: vi.fn(),
  renameCollection: vi.fn(),
  deleteCollection: vi.fn(),
  pinItemInCollection: vi.fn(),
  unpinItemInCollection: vi.fn(),
}));

vi.mock("@/persistence/library-preferences", () => ({
  getLibraryPreferences: vi.fn(),
  movePinnedCollectionBefore: vi.fn(),
  pinCollection: vi.fn(),
  unpinCollection: vi.fn(),
}));

const note = buildNote({ content: "A persisted note" }, { id: "n1", now: 1 });
const link = buildLink(
  { url: "https://example.com/old" },
  { id: "l1", now: 1 },
);

async function clickItemAction(name: string, item?: HTMLElement) {
  if (!screen.queryByRole("menuitem", { name })) {
    const trigger = item
      ? within(item).getByRole("button", { name: /^Actions for / })
      : (await screen.findAllByRole("button", { name: /^Actions for / }))[0];
    fireEvent.click(trigger);
  }
  fireEvent.click(await screen.findByRole("menuitem", { name }));
}

function sidebar() {
  return screen.getByRole("complementary", { name: "Sidebar" });
}

async function openJumpPalette(row: "Collections" | "Tags") {
  fireEvent.click(await within(sidebar()).findByRole("button", { name: row }));
  return screen.findByRole("dialog", { name: "Jump to a collection or tag" });
}

async function jumpTo(row: "Collections" | "Tags", name: string) {
  const palette = await openJumpPalette(row);
  fireEvent.click(await within(palette).findByRole("option", { name: new RegExp(`^${name}`) }));
}

describe("Library", () => {
  beforeEach(() => {
    vi.mocked(listItems).mockReset();
    vi.mocked(deleteItem).mockReset();
    vi.mocked(updateNote).mockReset();
    vi.mocked(updateLink).mockReset();
    vi.mocked(enrichLinkPreview).mockReset();
    vi.mocked(requestManualPreviewEnrich).mockReset();
    vi.mocked(requestManualPreviewEnrich).mockResolvedValue(undefined);
    vi.mocked(listTags).mockReset();
    vi.mocked(listTags).mockResolvedValue([]);
    vi.mocked(createTag).mockReset();
    vi.mocked(deleteTag).mockReset();
    vi.mocked(assignTagToItem).mockReset();
    vi.mocked(unassignTagFromItem).mockReset();
    vi.mocked(listCollections).mockReset();
    vi.mocked(listCollections).mockResolvedValue([]);
    vi.mocked(createCollection).mockReset();
    vi.mocked(assignCollectionToItem).mockReset();
    vi.mocked(pinItemInCollection).mockReset();
    vi.mocked(unpinItemInCollection).mockReset();
    vi.mocked(getLibraryPreferences).mockReset();
    vi.mocked(getLibraryPreferences).mockResolvedValue({
      id: "library",
      pinnedCollectionIds: [],
    });
    vi.mocked(pinCollection).mockReset();
    vi.mocked(unpinCollection).mockReset();
    vi.mocked(movePinnedCollectionBefore).mockReset();
  });

  test("an empty active library offers both imports even when Trash contains items", async () => {
    vi.mocked(listItems).mockResolvedValue([]);
    vi.mocked(listTrashedItems).mockResolvedValueOnce([{ ...buildNote({ content: "Deleted note" }, { id: "trash-only", now: 1 }), deletedAt: 2 }]);
    render(<Library />);
    expect(await screen.findByRole("heading", { name: "Start your library" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Import items" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Import backup" })).toHaveAttribute("href", "/settings#backup-heading");
  });

  test("opens a newly imported collection before the delayed library refresh", async () => {
    vi.mocked(listItems).mockResolvedValue([]);
    render(<Library />);
    await screen.findByRole("main", { name: "All items" });
    const collection = { id: "new-photos", name: "New photos", createdAt: 1, pinnedItemIds: [] };
    vi.mocked(listCollections).mockResolvedValue([collection]);
    act(() => { mockNavigation.push("/?collection=new-photos"); });
    expect(await screen.findByRole("main", { name: "New photos" })).toBeVisible();
    expect(mockNavigation.searchParams.get("collection")).toBe("new-photos");
    expect(mockNavigation.replace).not.toHaveBeenCalled();
  });

  test("clears a missing collection after confirming it is absent from storage", async () => {
    vi.mocked(listItems).mockResolvedValue([]);
    render(<Library />);
    await screen.findByRole("main", { name: "All items" });
    act(() => { mockNavigation.push("/?collection=missing"); });
    await waitFor(() => expect(mockNavigation.replace).toHaveBeenCalledWith("/", { scroll: false }));
    expect(mockNavigation.searchParams.has("collection")).toBe(false);
  });

  test("pins a collection from the jump palette", async () => {
    const collection = {
      id: "c1",
      name: "Reading",
      createdAt: 1,
      pinnedItemIds: [],
    };
    vi.mocked(listItems).mockResolvedValue([]);
    vi.mocked(listCollections).mockResolvedValue([collection]);
    vi.mocked(pinCollection).mockResolvedValue({
      id: "library",
      pinnedCollectionIds: [collection.id],
    });

    render(<Library />);

    const palette = await openJumpPalette("Collections");
    expect(await within(palette).findByRole("option", { name: /^Reading/ })).toHaveAttribute("aria-selected", "true");
    fireEvent.click(within(palette).getByRole("button", { name: "Pin" }));

    await waitFor(() => {
      expect(pinCollection).toHaveBeenCalledWith(collection.id);
    });
  });

  test.each(["idle", "failed", "ready"] as const)("manually fetches a %s link preview from the card menu", async (previewStatus) => {
    vi.mocked(listItems).mockResolvedValue([{ ...link, previewStatus, previewRetry: "none" }]);
    render(<Library />);
    await clickItemAction(previewStatus === "ready" ? "Refresh preview" : "Fetch preview");
    expect(requestManualPreviewEnrich).toHaveBeenCalledExactlyOnceWith(link.id, link.url);
  });

  test("disables manual preview fetching until the request finishes", async () => {
    vi.mocked(listItems).mockResolvedValue([link]);
    let finish!: () => void;
    vi.mocked(requestManualPreviewEnrich).mockReturnValue(new Promise<void>((resolve) => { finish = resolve; }));
    render(<Library />);
    await clickItemAction("Fetch preview");
    fireEvent.click((await screen.findAllByRole("button", { name: /^Actions for / }))[0]);
    const fetching = await screen.findByRole("menuitem", { name: "Fetching preview…" });
    expect(fetching).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(fetching);
    expect(requestManualPreviewEnrich).toHaveBeenCalledOnce();
    finish();
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Fetch preview" })).not.toHaveAttribute("aria-disabled", "true"));
  });

  test("does not offer link enrichment for note cards", async () => {
    vi.mocked(listItems).mockResolvedValue([note]);
    render(<Library />);
    fireEvent.click((await screen.findAllByRole("button", { name: /^Actions for / }))[0]);
    await screen.findByRole("menuitem", { name: "Edit" });
    expect(screen.queryByRole("menuitem", { name: /(?:Fetch|Refresh) preview/ })).not.toBeInTheDocument();
  });

  test("inspect appends selected images in one batch and updates to the last slide", async () => {
    const image = buildImage({ assetId: "a1", title: "Inspect gallery" }, { id: "i1", now: 1 });
    const updated = { ...image, assetIds: ["a1", "a2", "a3"] };
    vi.mocked(listItems).mockResolvedValue([image]);
    vi.mocked(appendImageAssetsToItem).mockResolvedValue(updated);
    mockNavigation.push("/?item=i1");
    const changed = vi.fn();
    window.addEventListener(ITEMS_CHANGED_EVENT, changed);
    try {
      render(<Library />);
      const add = await screen.findByRole("button", { name: "Add images" });
      const input = add.parentElement!.querySelector('input[type="file"][multiple]')!;
      fireEvent.change(input, { target: { files: [
        new File([new Uint8Array([2])], "second.png", { type: "image/png" }),
        new File(["bad"], "invalid.txt", { type: "text/plain" }),
      ] } });
      expect(await screen.findByRole("alert")).toHaveTextContent("No images were added.");
      expect(appendImageAssetsToItem).not.toHaveBeenCalled();
      expect(changed).not.toHaveBeenCalled();
      fireEvent.change(input, { target: { files: [
        new File([new Uint8Array([2])], "second.png", { type: "image/png" }),
        new File([new Uint8Array([3])], "third.png", { type: "image/png" }),
      ] } });
      await waitFor(() => expect(appendImageAssetsToItem).toHaveBeenCalledTimes(1));
      expect(vi.mocked(appendImageAssetsToItem).mock.calls[0]?.[1].map(upload => Array.from(upload.bytes))).toEqual([[2], [3]]);
      await waitFor(() => expect(mockNavigation.replace).toHaveBeenCalledWith("/?item=i1&slide=2", { scroll: false }));
      expect(changed).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener(ITEMS_CHANGED_EVENT, changed);
    }
  });

  test("shows only pinned collections in the sidebar and lists them first in the jump palette", async () => {
    vi.mocked(listItems).mockResolvedValue([]);
    vi.mocked(listCollections).mockResolvedValue([
      { id: "alpha", name: "Alpha", createdAt: 1, pinnedItemIds: [] },
      { id: "beta", name: "Beta", createdAt: 2, pinnedItemIds: [] },
    ]);
    vi.mocked(getLibraryPreferences).mockResolvedValue({
      id: "library",
      pinnedCollectionIds: ["beta"],
    });

    render(<Library />);

    expect(await within(sidebar()).findByRole("button", { name: "Beta" })).toBeInTheDocument();
    expect(within(sidebar()).queryByRole("button", { name: "Alpha" })).not.toBeInTheDocument();

    const palette = await openJumpPalette("Collections");
    expect(within(palette).getAllByRole("option").map(option => option.textContent?.replace(/\d+$/, ""))).toEqual(["Beta", "Alpha"]);
  });

  test("does not show the empty copy when loading fails", async () => {
    vi.mocked(listItems).mockRejectedValue(new Error("idb down"));
    render(<Library />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't load items.",
    );
    expect(screen.queryByText("No items yet.")).not.toBeInTheDocument();
    expect(screen.queryByText("Loading…")).not.toBeInTheDocument();
  });

  test("ITEMS_CHANGED refresh keeps the grid without Loading", async () => {
    vi.mocked(listItems).mockResolvedValue([note]);
    render(<Library />);
    expect(await screen.findByRole("listitem", { name: "A persisted note" })).toBeInTheDocument();

    let resolveNext!: (value: Item[]) => void;
    vi.mocked(listItems).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveNext = resolve;
        }),
    );

    window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));

    expect(screen.queryByText("Loading…")).not.toBeInTheDocument();
    expect(screen.getByRole("listitem", { name: "A persisted note" })).toBeInTheDocument();

    await waitFor(() => {
      expect(typeof resolveNext).toBe("function");
    });
    resolveNext([note]);
    await waitFor(() => {
      expect(listItems).toHaveBeenCalledTimes(2);
    });
    expect(screen.queryByText("Loading…")).not.toBeInTheDocument();
    expect(screen.getByRole("listitem", { name: "A persisted note" })).toBeInTheDocument();
  });

  test("clears an unknown URL tag only after tags finish loading", async () => {
    let resolveTags!: (tags: { id: string; name: string; createdAt: number }[]) => void;
    vi.mocked(listItems).mockResolvedValue([note]);
    vi.mocked(listTags).mockImplementationOnce(() => new Promise((resolve) => { resolveTags = resolve; }));
    mockNavigation.replace("/?tag=missing");
    mockNavigation.replace.mockClear();
    render(<Library />);

    expect((await screen.findAllByText("Loading…")).length).toBeGreaterThan(0);
    expect(mockNavigation.replace).not.toHaveBeenCalled();
    await waitFor(() => expect(resolveTags).toBeTypeOf("function"));
    resolveTags([]);

    await waitFor(() => {
      expect(mockNavigation.replace).toHaveBeenCalledWith("/", { scroll: false });
    });
  });

  test("clears a selected tag after an ITEMS_CHANGED refresh removes it", async () => {
    vi.mocked(listItems).mockResolvedValue([{ ...note, tagIds: ["t1"] }]);
    vi.mocked(listTags)
      .mockResolvedValueOnce([{ id: "t1", name: "Reading", createdAt: 1 }])
      .mockResolvedValue([]);
    mockNavigation.replace("/?tag=t1");
    mockNavigation.replace.mockClear();
    render(<Library />);
    await screen.findByRole("listitem", { name: "A persisted note" });
    expect(mockNavigation.replace).not.toHaveBeenCalled();

    window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));

    await waitFor(() => {
      expect(listTags).toHaveBeenCalledTimes(2);
      expect(mockNavigation.replace).toHaveBeenCalledWith("/", { scroll: false });
    });
  });

  test("shows active filters and clears them while preserving collection, sort, and layout", async () => {
    const collection = { id: "c1", name: "Reading", createdAt: 1, pinnedItemIds: [] };
    const taggedNote = { ...note, collectionIds: ["c1"], tagIds: ["t1"] };
    vi.mocked(listItems).mockResolvedValue([taggedNote]);
    vi.mocked(listTags).mockResolvedValue([{ id: "t1", name: "Research", createdAt: 1 }]);
    vi.mocked(listCollections).mockResolvedValue([collection]);
    mockNavigation.replace("/?collection=c1&q=no-match&tag=t1&type=note&item=n1&sort=oldest&layout=list");
    mockNavigation.replace.mockClear();
    render(<Library />);

    await screen.findByRole("heading", { name: `No results for “${isolate("no-match")}”` });
    const banner = screen.getByRole("banner");
    expect(within(banner).getByRole("button", { name: "Remove search filter: no-match" })).toBeInTheDocument();
    expect(within(banner).getByRole("button", { name: "Remove type filter: Notes" })).toBeInTheDocument();
    expect(within(banner).getByRole("button", { name: "Remove tag filter: Research" })).toBeInTheDocument();

    fireEvent.click(within(banner).getByRole("button", { name: "Remove type filter: Notes" }));
    expect(document.activeElement).toBe(screen.getByRole("searchbox", { name: "Search" }));
    const afterTypeRemoval = new URLSearchParams(mockNavigation.push.mock.lastCall?.[0].split("?")[1]);
    expect(afterTypeRemoval.get("collection")).toBe("c1");
    expect(afterTypeRemoval.get("q")).toBe("no-match");
    expect(afterTypeRemoval.get("tag")).toBe("t1");
    expect(afterTypeRemoval.has("type")).toBe(false);
    expect(afterTypeRemoval.get("item")).toBe("n1");
    expect(within(banner).getByRole("button", { name: "Remove search filter: no-match" })).toBeInTheDocument();
    expect(within(banner).getByRole("button", { name: "Remove tag filter: Research" })).toBeInTheDocument();
    expect(within(banner).queryByRole("button", { name: "Remove type filter: Notes" })).not.toBeInTheDocument();

    fireEvent.click(within(banner).getByRole("button", { name: "Clear filters" }));
    expect(document.activeElement).toBe(screen.getByRole("searchbox", { name: "Search" }));
    await waitFor(() => {
      const href = vi.mocked(mockNavigation.push).mock.lastCall?.[0];
      expect(href).toBeDefined();
      const params = new URLSearchParams(href?.split("?")[1]);
      expect(params.get("collection")).toBe("c1");
      expect(params.get("sort")).toBe("oldest");
      expect(params.get("layout")).toBe("list");
      expect(params.has("q")).toBe(false);
      expect(params.has("tag")).toBe(false);
      expect(params.has("type")).toBe(false);
      expect(params.has("item")).toBe(false);
    });
  });

  test("broadens a scoped empty search while preserving its query, layout and sort", async () => {
    vi.mocked(listItems).mockResolvedValue([note]);
    vi.mocked(listCollections).mockResolvedValue([{ id: "c1", name: "Reading", createdAt: 1, pinnedItemIds: [] }]);
    mockNavigation.replace("/?collection=c1&q=persisted&type=image&sort=oldest&layout=list");
    mockNavigation.push.mockClear();
    render(<Library />);
    expect(await screen.findByRole("heading", { name: `No results for “${isolate("persisted")}”` })).toBeVisible();
    expect(screen.getByText("Searching Reading · image items")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Search entire library" }));
    await waitFor(() => {
      const params = new URLSearchParams(mockNavigation.push.mock.lastCall?.[0].split("?")[1]);
      expect(params.get("q")).toBe("persisted");
      expect(params.get("sort")).toBe("oldest");
      expect(params.get("layout")).toBe("list");
      expect(params.has("collection")).toBe(false);
      expect(params.has("type")).toBe(false);
      expect(params.has("tag")).toBe(false);
      expect(params.has("unsorted")).toBe(false);
    });
    expect(screen.getByRole("searchbox", { name: "Search" })).toHaveFocus();
    const results = await screen.findAllByRole("link", { name: "Open A persisted note" });
    expect(results).toHaveLength(2);
    expect(results[1]).toBeVisible();
  });

  test.each([
    ["Unsorted", "/?unsorted=1&q=missing&type=note", "/?unsorted=1"],
    ["Trash", "/?trash=1&q=missing&type=note", "/?trash=1"],
  ])("Clear filters preserves the %s destination", async (_destination, initialUrl, expectedUrl) => {
    vi.mocked(listItems).mockResolvedValue([]);
    mockNavigation.replace(initialUrl);
    mockNavigation.replace.mockClear();
    render(<Library />);

    const banner = screen.getByRole("banner");
    await within(banner).findByRole("button", { name: "Clear filters" });
    fireEvent.click(within(banner).getByRole("button", { name: "Clear filters" }));

    expect(mockNavigation.push).toHaveBeenLastCalledWith(expectedUrl, { scroll: false });
    expect(screen.getByRole("searchbox", { name: "Search" })).toHaveFocus();
  });

  test("type menu counts use collection, tag, and search scope while sidebar counts stay global", async () => {
    const inScopeNote = { ...buildNote({ content: "needle note" }, { id: "scope-note", now: 1 }), collectionIds: ["c1"], tagIds: ["t1"] };
    const inScopeLink = { ...buildLink({ title: "needle link", url: "https://example.com/needle" }, { id: "scope-link", now: 2 }), collectionIds: ["c1"], tagIds: ["t1"] };
    const outsideNote = { ...buildNote({ content: "needle outside" }, { id: "outside-note", now: 3 }), collectionIds: ["c2"], tagIds: ["t1"] };
    const untaggedNote = { ...buildNote({ content: "needle untagged" }, { id: "untagged-note", now: 4 }), collectionIds: ["c1"], tagIds: [] };
    vi.mocked(listItems).mockResolvedValue([inScopeNote, inScopeLink, outsideNote, untaggedNote]);
    vi.mocked(listTags).mockResolvedValue([{ id: "t1", name: "Research", createdAt: 1 }]);
    vi.mocked(listCollections).mockResolvedValue([
      { id: "c1", name: "Reading", createdAt: 1, pinnedItemIds: [] },
      { id: "c2", name: "Other", createdAt: 2, pinnedItemIds: [] },
    ]);
    mockNavigation.replace("/?collection=c1&tag=t1&q=needle&type=note");
    mockNavigation.replace.mockClear();
    render(<Library />);

    await waitFor(() => expect(screen.getByRole("main")).toHaveTextContent("needle note"));
    fireEvent.click(screen.getByRole("combobox", { name: "Filter by type: Notes" }));
    const options = screen.getByRole("listbox", { name: "Filter by type" });
    expect(within(within(options).getByRole("option", { name: /All types/ })).getByText("2")).toBeInTheDocument();
    expect(within(within(options).getByRole("option", { name: /Links/ })).getByText("1")).toBeInTheDocument();
    expect(within(within(options).getByRole("option", { name: /Notes/ })).getByText("1")).toBeInTheDocument();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });

    const allItems = screen.getByRole("button", { name: "All items" });
    expect(within(allItems).getByText("4")).toBeInTheDocument();
  });

  test("All items navigation retains and summarizes search and tag filters", async () => {
    const tagged = { ...note, tagIds: ["t1"], collectionIds: ["c1"] };
    vi.mocked(listItems).mockResolvedValue([tagged]);
    vi.mocked(listTags).mockResolvedValue([{ id: "t1", name: "Research", createdAt: 1 }]);
    vi.mocked(listCollections).mockResolvedValue([{ id: "c1", name: "Reading", createdAt: 1, pinnedItemIds: [] }]);
    mockNavigation.replace("/?collection=c1&q=persisted&tag=t1");
    mockNavigation.replace.mockClear();
    render(<Library />);

    await waitFor(() => expect(screen.getByRole("main")).toHaveTextContent("A persisted note"));
    fireEvent.click(screen.getByRole("button", { name: "All items" }));

    expect(mockNavigation.push).toHaveBeenLastCalledWith("/?q=persisted&tag=t1", { scroll: false });
    const summary = screen.getByRole("group", { name: "Active filters" });
    expect(within(summary).getByRole("button", { name: "Remove search filter: persisted" })).toBeVisible();
    expect(within(summary).getByRole("button", { name: "Remove tag filter: Research" })).toBeVisible();
  });

  test("refreshes the library when its tab regains focus", async () => {
    const captured = buildNote({ content: "Captured while away" }, { id: "n2", now: 2 });
    vi.mocked(listItems).mockResolvedValueOnce([note]).mockResolvedValue([note, captured]);
    render(<Library />);
    expect(await screen.findByRole("listitem", { name: "A persisted note" })).toBeInTheDocument();

    window.dispatchEvent(new Event("focus"));

    expect(await screen.findByRole("listitem", { name: "Captured while away" })).toBeInTheDocument();
    expect(screen.queryByText("Loading…")).not.toBeInTheDocument();
  });

  test("moves an item to Trash immediately and undo restores exactly that item", async () => {
    vi.mocked(listItems).mockResolvedValue([note]);
    vi.mocked(deleteItem).mockImplementation(async () => { vi.mocked(listItems).mockResolvedValue([]); });
    vi.mocked(restoreItems).mockResolvedValue(["n1"]);
    render(<Library />);
    await screen.findByRole("listitem", { name: "A persisted note" });
    await clickItemAction("Move to Trash");
    await waitFor(() => expect(deleteItem).toHaveBeenCalledWith("n1"));
    expect(screen.queryByText("Move this item to Trash?")).not.toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Start your library" })).toBeInTheDocument();
    const undo = await screen.findByRole("button", { name: /^Undo moving/ });
    vi.mocked(listItems).mockResolvedValue([note]);
    fireEvent.click(undo);
    await waitFor(() => expect(restoreItems).toHaveBeenCalledWith(["n1"]));
    expect(await screen.findByRole("listitem", { name: "A persisted note" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Undo moving/ })).not.toBeInTheDocument();
  });

  test("offers Trash undo in the toolbar slot and dismisses it on request", async () => {
    vi.mocked(listItems).mockResolvedValue([note]);
    vi.mocked(deleteItem).mockImplementation(async () => { vi.mocked(listItems).mockResolvedValue([]); });
    render(<Library />);
    await screen.findByRole("listitem", { name: "A persisted note" });
    await clickItemAction("Move to Trash");

    const undo = await screen.findByRole("button", { name: /^Undo moving/ });
    expect(undo.closest("[data-library-toolbar-row]")).not.toBeNull();
    expect(within(screen.getByRole("main")).queryByText(`Moved “${isolate("A persisted note")}” to Trash.`, { exact: false })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Dismiss Trash notice" }));
    expect(screen.queryByRole("button", { name: /^Undo moving/ })).not.toBeInTheDocument();
  });

  test("groups rapid Trash moves into one notice and restores them together", async () => {
    const other = buildNote({ content: "other note" }, { id: "n2", now: 2 });
    vi.mocked(listItems).mockResolvedValue([note, other]);
    vi.mocked(deleteItem).mockResolvedValue(undefined);
    vi.mocked(restoreItems).mockResolvedValue(["n1", "n2"]);
    render(<Library />);
    await screen.findByRole("listitem", { name: "A persisted note" });
    await clickItemAction("Move to Trash", screen.getByRole("listitem", { name: "A persisted note" }));
    await waitFor(() => expect(screen.queryByRole("menuitem", { name: "Move to Trash" })).not.toBeInTheDocument());
    await clickItemAction("Move to Trash", screen.getByRole("listitem", { name: "other note" }));

    expect(await screen.findByText("Moved 2 items to Trash.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Undo moving 2 items to Trash" }));
    await waitFor(() => expect(restoreItems).toHaveBeenCalledWith(["n1", "n2"]));
    await waitFor(() => expect(screen.queryByRole("button", { name: /^Undo moving/ })).not.toBeInTheDocument());
  });

  test("keeps Undo available when restoration fails", async () => {
    vi.mocked(listItems).mockResolvedValue([note]);
    vi.mocked(deleteItem).mockImplementation(async () => { vi.mocked(listItems).mockResolvedValue([]); });
    vi.mocked(restoreItems).mockRejectedValue(new Error("idb down"));
    render(<Library />);
    await screen.findByRole("listitem", { name: "A persisted note" });
    await clickItemAction("Move to Trash");
    fireEvent.click(await screen.findByRole("button", { name: /^Undo moving/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Try Undo again or open Trash");
    expect(screen.getByRole("button", { name: /^Undo moving/ })).toBeEnabled();
  });

  test("does not steal focus while a Trash write is pending", async () => {
    let finish!: () => void;
    vi.mocked(listItems).mockResolvedValue([note]);
    vi.mocked(deleteItem).mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    render(<Library />);
    await clickItemAction("Move to Trash");
    const search = screen.getByRole("searchbox");
    search.focus();
    await act(async () => finish());
    expect(search).toHaveFocus();
    expect(deleteItem).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole("button", { name: /^Undo moving/ })).toBeEnabled();
  });

  test("retries a failed library load without clearing the query", async () => {
    mockNavigation.replace("/?q=persisted");
    vi.mocked(listItems).mockRejectedValueOnce(new Error("idb down")).mockResolvedValue([note]);
    render(<Library />);
    fireEvent.click(await screen.findByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument());
    expect(listItems).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("searchbox")).toHaveValue("persisted");
  });

  test("shows an alert when delete fails and keeps the item", async () => {
    vi.mocked(listItems).mockResolvedValue([note]);
    vi.mocked(deleteItem).mockRejectedValue(new Error("idb down"));
    render(<Library />);

    await clickItemAction("Move to Trash");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't move item to Trash.",
    );
    expect(screen.getByRole("listitem", { name: "A persisted note", hidden: true })).toBeInTheDocument();
  });

  test("does not save a note edit until Save note", async () => {
    vi.mocked(listItems).mockResolvedValue([note]);
    render(<Library />);

    await clickItemAction("Edit");
    fireEvent.change(screen.getByLabelText("Note content"), {
      target: { value: "changed" },
    });

    expect(updateNote).not.toHaveBeenCalled();
  });

  test("cancel edit restores the original content", async () => {
    vi.mocked(listItems).mockResolvedValue([note]);
    render(<Library />);

    await clickItemAction("Edit");
    fireEvent.change(screen.getByLabelText("Note content"), {
      target: { value: "changed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Cancel edit" }));

    expect(updateNote).not.toHaveBeenCalled();
    expect(screen.getByRole("listitem", { name: "A persisted note" })).toBeInTheDocument();
  });

  test("save note edit persists new content", async () => {
    const updated = { ...note, content: "changed", updatedAt: 2 };
    vi.mocked(listItems)
      .mockResolvedValueOnce([note])
      .mockResolvedValue([updated]);
    vi.mocked(updateNote).mockResolvedValue(updated);
    render(<Library />);

    await clickItemAction("Edit");
    fireEvent.change(screen.getByLabelText("Note content"), {
      target: { value: "changed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));

    await waitFor(() => {
      expect(updateNote).toHaveBeenCalledWith("n1", { content: "changed", format: "plain" });
    });
    expect(await screen.findByRole("listitem", { name: "changed" })).toBeInTheDocument();
  });

  test("opens a Markdown note on its own page", async () => {
    const markdown = buildNote(
      { content: "# Card study\n\n- Check corners", format: "markdown" },
      { id: "n-md", now: 1 },
    );
    vi.mocked(listItems).mockResolvedValue([markdown]);
    vi.mocked(updateNote).mockResolvedValue(markdown);
    render(<Library />);

    expect(await screen.findByRole("link", { name: /Card study/ })).toHaveAttribute("href", "/items/n-md?from=%2F");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("Ctrl+Enter saves a note edit from the textarea", async () => {
    const updated = { ...note, content: "from shortcut", updatedAt: 2 };
    vi.mocked(listItems)
      .mockResolvedValueOnce([note])
      .mockResolvedValue([updated]);
    vi.mocked(updateNote).mockResolvedValue(updated);
    render(<Library />);

    await clickItemAction("Edit");
    const field = screen.getByLabelText("Note content");
    fireEvent.change(field, { target: { value: "from shortcut" } });
    fireEvent.keyDown(field, { key: "Enter", ctrlKey: true });

    await waitFor(() => {
      expect(updateNote).toHaveBeenCalledWith("n1", {
        content: "from shortcut",
        format: "plain",
      });
    });
  });

  test("empty note edit shows a validation alert", async () => {
    vi.mocked(listItems).mockResolvedValue([note]);
    vi.mocked(updateNote).mockRejectedValue(
      new NoteValidationError("Note content is required"),
    );
    render(<Library />);

    await clickItemAction("Edit");
    fireEvent.change(screen.getByLabelText("Note content"), {
      target: { value: "   " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Note content is required",
    );
    expect(screen.getByLabelText("Note content")).toBeInTheDocument();
  });

  test("rejects a javascript URL when saving a link edit", async () => {
    vi.mocked(listItems).mockResolvedValue([link]);
    vi.mocked(updateLink).mockRejectedValue(
      new LinkValidationError("Enter an http or https URL"),
    );
    render(<Library />);

    await clickItemAction("Edit");
    fireEvent.change(screen.getByLabelText("URL"), {
      target: { value: "javascript:alert(1)" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Enter an http or https URL",
    );
    expect(updateLink).toHaveBeenCalledWith("l1", {
      url: "javascript:alert(1)",
      title: "",
      noteContent: "",
      noteFormat: "plain",
    });
  });

  test("save link edit persists a new https URL", async () => {
    const updated = { ...link, url: "https://example.com/new", updatedAt: 2 };
    vi.mocked(listItems)
      .mockResolvedValueOnce([link])
      .mockResolvedValue([updated]);
    vi.mocked(updateLink).mockResolvedValue(updated);
    render(<Library />);

    await clickItemAction("Edit");
    fireEvent.change(screen.getByLabelText("URL"), {
      target: { value: "https://example.com/new" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(updateLink).toHaveBeenCalledWith("l1", {
        url: "https://example.com/new",
        title: "",
        noteContent: "",
        noteFormat: "plain",
      });
    });
    expect(enrichLinkPreview).toHaveBeenCalledWith(
      "l1",
      "https://example.com/new",
    );
    await waitFor(() => {
      expect(
        screen.getAllByRole("link", { name: "example.com/new" })[0],
      ).toHaveAttribute("href", "https://example.com/new");
    });
  });

  test("saves a Markdown personal link note without changing preview metadata", async () => {
    const withNote = { ...link, noteContent: "## Why I saved this", noteFormat: "markdown" as const, previewDescription: "Website description" };
    vi.mocked(listItems).mockResolvedValueOnce([link]).mockResolvedValue([withNote]);
    vi.mocked(updateLink).mockResolvedValue(withNote);
    render(<Library />);

    await clickItemAction("Edit");
    fireEvent.change(screen.getByLabelText("My note (optional)"), { target: { value: "## Why I saved this" } });
    fireEvent.click(screen.getByRole("button", { name: "Markdown" }));
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(updateLink).toHaveBeenCalledWith("l1", {
      url: link.url,
      title: link.title,
      noteContent: "## Why I saved this",
      noteFormat: "markdown",
    }));
  });

  test("offers a saved personal link note without replacing website description", async () => {
    vi.mocked(listItems).mockResolvedValue([{ ...link, noteContent: "## Why I saved this", noteFormat: "markdown", previewDescription: "Website description" }]);
    render(<Library />);
    expect(await screen.findByRole("link", { name: /Open notes for/ })).toHaveAttribute("href", expect.stringContaining("/items/l1"));
    expect(screen.getByText("Website description")).toBeInTheDocument();
  });

  test("uses the site favicon without loading the remote preview image", async () => {
    const ready = {
      ...link,
      previewStatus: "ready" as const,
      previewImageUrl: "https://cdn.example.com/og.png",
      previewTitle: "Example Site",
    };
    vi.mocked(listItems).mockResolvedValue([ready]);
    render(<Library />);

    await screen.findByRole("heading", { name: "Example Site" });
    expect(
      document.querySelector('img[src="https://cdn.example.com/og.png"]'),
    ).toBeNull();
    expect(
      document.querySelector(
        'img[src="https://www.google.com/s2/favicons?domain=example.com&sz=128"]',
      ),
    ).toBeInTheDocument();
    const links = screen.getAllByRole("link", { name: "Example Site" });
    expect(links.length).toBeGreaterThanOrEqual(1);
    expect(links[0]).toHaveAttribute("href", "https://example.com/old");
  });

  test("shows note content and compact link metadata without a letter thumbnail", async () => {
    vi.mocked(listItems).mockResolvedValue([note, link]);
    render(<Library />);

    expect(await screen.findByRole("img", { name: "Note" })).toBeInTheDocument();
    expect(screen.queryByText("Link")).not.toBeInTheDocument();
    expect(screen.getAllByText("A persisted note").length).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("link", { name: "example.com/old" })[0],
    ).toHaveAttribute("href", "https://example.com/old");
    expect(screen.getAllByText("example.com").length).toBeGreaterThanOrEqual(1);
  });
});

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("Library pending mutations", () => {
  beforeEach(() => {
    vi.mocked(listItems).mockReset();
    vi.mocked(deleteItem).mockReset();
    vi.mocked(updateNote).mockReset();
    vi.mocked(updateLink).mockReset();
    vi.mocked(listTags).mockReset();
    vi.mocked(listTags).mockResolvedValue([]);
    vi.mocked(createTag).mockReset();
    vi.mocked(assignTagToItem).mockReset();
    vi.mocked(unassignTagFromItem).mockReset();
    vi.mocked(listCollections).mockReset();
    vi.mocked(listCollections).mockResolvedValue([]);
    vi.mocked(createCollection).mockReset();
    vi.mocked(assignCollectionToItem).mockReset();
  });

  test("does not start a second note save while one is pending", async () => {
    const hold = deferred<typeof note>();
    vi.mocked(listItems).mockResolvedValue([note]);
    vi.mocked(updateNote).mockReturnValue(hold.promise);
    render(<Library />);

    await clickItemAction("Edit");
    fireEvent.change(screen.getByLabelText("Note content"), {
      target: { value: "changed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    fireEvent.click(await screen.findByRole("button", { name: "Saving…" }));

    expect(updateNote).toHaveBeenCalledTimes(1);
    hold.resolve({ ...note, content: "changed", updatedAt: 2 });
  });

  test("keeps the draft and shows an error when a pending save fails", async () => {
    const hold = deferred<typeof note>();
    vi.mocked(listItems).mockResolvedValue([note]);
    vi.mocked(updateNote).mockReturnValue(hold.promise);
    render(<Library />);

    await clickItemAction("Edit");
    fireEvent.change(screen.getByLabelText("Note content"), {
      target: { value: "changed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    await screen.findByRole("button", { name: "Saving…" });
    hold.reject(new Error("idb down"));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't save note.",
    );
    expect(screen.getByLabelText("Note content")).toHaveValue("changed");
    expect(screen.getByRole("button", { name: "Cancel edit" })).toBeEnabled();
  });

  test("blocks Edit on another item while a save is pending", async () => {
    const other = buildNote({ content: "other note" }, { id: "n2", now: 2 });
    const hold = deferred<typeof note>();
    vi.mocked(listItems).mockResolvedValue([note, other]);
    vi.mocked(updateNote).mockReturnValue(hold.promise);
    render(<Library />);

    await clickItemAction("Edit");
    fireEvent.change(screen.getByLabelText("Note content"), {
      target: { value: "changed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));

    expect(screen.getByRole("dialog", { name: "Edit note" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel edit" })).toBeDisabled();
    hold.resolve({ ...note, content: "changed", updatedAt: 2 });
  });

  test("cancel cannot run during a pending save", async () => {
    const hold = deferred<typeof note>();
    vi.mocked(listItems).mockResolvedValue([note]);
    vi.mocked(updateNote).mockReturnValue(hold.promise);
    render(<Library />);

    await clickItemAction("Edit");
    fireEvent.change(screen.getByLabelText("Note content"), {
      target: { value: "changed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));

    expect(
      await screen.findByRole("button", { name: "Cancel edit" }),
    ).toBeDisabled();

    hold.resolve({ ...note, content: "changed", updatedAt: 2 });
  });
});
describe("Library focus management", () => {
  beforeEach(() => {
    vi.mocked(listItems).mockReset();
    vi.mocked(deleteItem).mockReset();
    vi.mocked(updateNote).mockReset();
    vi.mocked(updateLink).mockReset();
    vi.mocked(listTags).mockReset();
    vi.mocked(listTags).mockResolvedValue([]);
    vi.mocked(createTag).mockReset();
    vi.mocked(assignTagToItem).mockReset();
    vi.mocked(unassignTagFromItem).mockReset();
    vi.mocked(listCollections).mockReset();
    vi.mocked(listCollections).mockResolvedValue([]);
    vi.mocked(createCollection).mockReset();
    vi.mocked(assignCollectionToItem).mockReset();
  });

  test("moves focus for edit, cancel, and removed item", async () => {
    vi.mocked(listItems).mockResolvedValue([note]);
    vi.mocked(deleteItem).mockImplementation(async () => { vi.mocked(listItems).mockResolvedValue([]); });
    render(<Library />);

    await clickItemAction("Edit");
    await waitFor(() => expect(screen.getByLabelText("Note content")).toHaveFocus());

    fireEvent.click(screen.getByRole("button", { name: "Cancel edit" }));
    await waitFor(() => expect(screen.getByRole("button", { name: /^Actions for / })).toHaveFocus());

    await clickItemAction("Move to Trash");
    await waitFor(() => {
      expect(deleteItem).toHaveBeenCalledWith("n1");
    });
    expect(await screen.findByRole("heading", { name: "Start your library" })).toBeInTheDocument();

    await waitFor(() => expect(screen.getByRole("heading", { name: "All items" })).toHaveFocus());
  });
});

describe("Library tags", () => {
  beforeEach(() => {
    vi.mocked(listItems).mockReset();
    vi.mocked(deleteItem).mockReset();
    vi.mocked(updateNote).mockReset();
    vi.mocked(updateLink).mockReset();
    vi.mocked(listTags).mockReset();
    vi.mocked(listTags).mockResolvedValue([]);
    vi.mocked(createTag).mockReset();
    vi.mocked(assignTagToItem).mockReset();
    vi.mocked(unassignTagFromItem).mockReset();
    vi.mocked(listCollections).mockReset();
    vi.mocked(listCollections).mockResolvedValue([]);
    vi.mocked(createCollection).mockReset();
    vi.mocked(assignCollectionToItem).mockReset();
  });

  test("keeps Preview enabled and the tag menu mounted during assignment", async () => {
    vi.mocked(getLibraryPreferences).mockResolvedValue({ id: "library", pinnedCollectionIds: [] });
    const tag = { id: "t1", name: "inspiration", createdAt: 1 };
    vi.mocked(listItems).mockResolvedValue([note]);
    vi.mocked(listTags).mockResolvedValue([tag]);
    vi.mocked(createTag).mockResolvedValue(tag);
    let finish!: (item: typeof note) => void;
    vi.mocked(assignTagToItem).mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    render(<Library />);
    fireEvent.click((await screen.findAllByRole("button", { name: /^Actions for / }))[0]);
    fireEvent.click(await screen.findByRole("menuitem", { name: "Tags" }));
    const row = await screen.findByRole("menuitemcheckbox", { name: "inspiration" });
    fireEvent.click(row);
    await waitFor(() => expect(assignTagToItem).toHaveBeenCalledOnce());
    expect(screen.getByRole("button", { name: /^Preview$/ })).toBeEnabled();
    expect(screen.getByRole("menuitemcheckbox", { name: "inspiration" })).toBe(row);
    expect(row).not.toHaveAttribute("data-disabled");
    await act(async () => finish({ ...note, tagIds: [tag.id] }));
  });

  test("scan face shows tag chips without empty-state copy", async () => {
    const tagged = { ...note, tagIds: ["t1"], updatedAt: 2 };
    const tag = { id: "t1", name: "inspiration", createdAt: 1 };
    vi.mocked(listItems).mockResolvedValue([tagged]);
    vi.mocked(listTags).mockResolvedValue([tag]);
    render(<Library />);

    const main = await screen.findByRole("main");
    fireEvent.click(await within(main).findByRole("button", { name: "1 tag" }));
    expect(await within(main).findByText("inspiration")).toBeInTheDocument();
    expect(within(main).queryByText("No tags yet.")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^Actions for / }),
    ).toBeInTheDocument();
  });

  test("opens item organization in a dedicated drawer", async () => {
    vi.mocked(listItems).mockResolvedValue([note]);
    vi.mocked(listTags).mockResolvedValue([
      { id: "t1", name: "inspiration", createdAt: 1 },
    ]);
    render(<Library />);

    await screen.findByRole("listitem", { name: "A persisted note" });
    await clickItemAction("Organize");

    expect(
      screen.getByRole("dialog", { name: "Organize A persisted note" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Add tag")).toBeInTheDocument();
    expect(screen.getByLabelText("Move to collection")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "inspiration" })).toBeVisible();
    fireEvent.change(screen.getByLabelText("Add tag"), { target: { value: "in" } });
    expect(screen.getByRole("button", { name: "inspiration" })).toBeVisible();
    fireEvent.change(screen.getByLabelText("Add tag"), { target: { value: "no match" } });
    expect(screen.queryByRole("button", { name: "inspiration" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create tag “no match”" })).toBeVisible();
  });

  test("adds a tag to an item and shows the name after reload", async () => {
    const tagged = { ...note, tagIds: ["t1"], updatedAt: 2 };
    const tag = { id: "t1", name: "inspiration", createdAt: 1 };
    vi.mocked(listItems)
      .mockResolvedValueOnce([note])
      .mockResolvedValue([tagged]);
    vi.mocked(listTags)
      .mockResolvedValueOnce([])
      .mockResolvedValue([tag]);
    vi.mocked(createTag).mockResolvedValue(tag);
    vi.mocked(assignTagToItem).mockResolvedValue(tagged);
    render(<Library />);

    await clickItemAction("Organize");
    fireEvent.change(screen.getByLabelText("Add tag"), {
      target: { value: "inspiration" },
    });
    fireEvent.keyDown(screen.getByLabelText("Add tag"), { key: "Enter" });

    await waitFor(() => {
      expect(createTag).toHaveBeenCalledWith({ name: "inspiration" });
      expect(assignTagToItem).toHaveBeenCalledWith("n1", "t1");
    });
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    fireEvent.click(await within(screen.getByRole("main")).findByRole("button", { name: "1 tag" }));
    await waitFor(() => {
      expect(
        within(screen.getByRole("main")).getByText("inspiration"),
      ).toBeInTheDocument();
    });
  });

  test("clicking a tag chip filters the library and writes tag to the URL", async () => {
    const other = buildNote({ content: "other note" }, { id: "n2", now: 2 });
    const tagged = { ...note, tagIds: ["t1"], updatedAt: 2 };
    const tag = { id: "t1", name: "inspiration", createdAt: 1 };
    vi.mocked(listItems).mockResolvedValue([tagged, other]);
    vi.mocked(listTags).mockResolvedValue([tag]);
    render(<Library />);

    await screen.findByRole("listitem", { name: "A persisted note" });
    fireEvent.click(within(screen.getByRole("main")).getByRole("button", { name: "1 tag" }));
    fireEvent.click(
      within(screen.getByRole("main")).getByRole("button", {
        name: "inspiration",
      }),
    );

    expect(mockNavigation.push).toHaveBeenCalledWith("/?tag=t1", {
      scroll: false,
    });
    expect(screen.getByRole("listitem", { name: "A persisted note" })).toBeInTheDocument();
    expect(screen.queryByRole("listitem", { name: "other note" })).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "inspiration" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove tag filter: inspiration" }),
    ).toHaveTextContent("inspiration");

    fireEvent.click(screen.getByRole("button", { name: "Remove tag filter: inspiration" }));

    expect(mockNavigation.push).toHaveBeenCalledWith("/", {
      scroll: false,
    });
    expect(screen.getByRole("listitem", { name: "other note" })).toBeInTheDocument();
  });

  test("removes a tag from an item without deleting the tag library row", async () => {
    const tagged = { ...note, tagIds: ["t1"], updatedAt: 2 };
    const untagged = { ...note, tagIds: [], updatedAt: 3 };
    const tag = { id: "t1", name: "inspiration", createdAt: 1 };
    vi.mocked(listItems)
      .mockResolvedValueOnce([tagged])
      .mockResolvedValue([untagged]);
    vi.mocked(listTags).mockResolvedValue([tag]);
    vi.mocked(unassignTagFromItem).mockResolvedValue(untagged);
    render(<Library />);

    fireEvent.click(await within(screen.getByRole("main")).findByRole("button", { name: "1 tag" }));
    await within(screen.getByRole("main")).findByRole("button", { name: "Remove tag inspiration" });
    fireEvent.click(
      screen.getByRole("button", { name: "Remove tag inspiration" }),
    );

    await waitFor(() => {
      expect(unassignTagFromItem).toHaveBeenCalledWith("n1", "t1");
    });
    await waitFor(() => {
      expect(
        within(screen.getByRole("main")).queryByRole("button", { name: "1 tag" }),
      ).not.toBeInTheDocument();
    });
    const palette = await openJumpPalette("Tags");
    expect(within(palette).getByRole("option", { name: /^inspiration/ })).toBeInTheDocument();
    expect(listTags).toHaveBeenCalled();
  });
});

describe("Library type filter", () => {
  beforeEach(() => {
    vi.mocked(listItems).mockReset();
    vi.mocked(listTags).mockReset();
    vi.mocked(listTags).mockResolvedValue([]);
    vi.mocked(listCollections).mockReset();
    vi.mocked(listCollections).mockResolvedValue([]);
  });

  test("filters by type and keeps tag AND semantics", async () => {
    const designNote = {
      ...buildNote({ content: "design note" }, { id: "n1", now: 1 }),
      tagIds: ["t1"],
    };
    const designLink = {
      ...buildLink(
        { title: "Design link", url: "https://example.com/design" },
        { id: "l1", now: 2 },
      ),
      tagIds: ["t1"],
    };
    const plainLink = buildLink(
      { title: "Other link", url: "https://example.com/other" },
      { id: "l2", now: 3 },
    );
    vi.mocked(listItems).mockResolvedValue([designNote, designLink, plainLink]);
    vi.mocked(listTags).mockResolvedValue([
      { id: "t1", name: "design", createdAt: 1 },
    ]);
    render(<Library />);

    await screen.findByRole("listitem", { name: "design note" });
    pickTopMenu("Filter by type", "Links");

    expect(mockNavigation.push).toHaveBeenCalledWith("/?type=link", {
      scroll: false,
    });
    expect(screen.queryByRole("listitem", { name: "design note" })).not.toBeInTheDocument();
    expect(screen.getByText("Design link")).toBeInTheDocument();
    expect(screen.getByText("Other link")).toBeInTheDocument();

    fireEvent.click(within(screen.getByRole("main")).getByRole("button", { name: "1 tag" }));
    fireEvent.click(screen.getByRole("button", { name: "design" }));

    expect(mockNavigation.push).toHaveBeenCalledWith("/?tag=t1&type=link", {
      scroll: false,
    });
    expect(screen.getByText("Design link")).toBeInTheDocument();
    expect(screen.queryByText("Other link")).not.toBeInTheDocument();
    expect(screen.queryByRole("listitem", { name: "design note" })).not.toBeInTheDocument();

    pickTopMenu("Filter by type", "All types");

    expect(mockNavigation.push).toHaveBeenCalledWith("/?tag=t1", {
      scroll: false,
    });
    expect(screen.getByText("Design link")).toBeInTheDocument();
  });
});

describe("Library collections", () => {
  beforeEach(() => {
    vi.mocked(listItems).mockReset();
    vi.mocked(deleteItem).mockReset();
    vi.mocked(updateNote).mockReset();
    vi.mocked(updateLink).mockReset();
    vi.mocked(listTags).mockReset();
    vi.mocked(listTags).mockResolvedValue([]);
    vi.mocked(createTag).mockReset();
    vi.mocked(assignTagToItem).mockReset();
    vi.mocked(unassignTagFromItem).mockReset();
    vi.mocked(listCollections).mockReset();
    vi.mocked(listCollections).mockResolvedValue([]);
    vi.mocked(createCollection).mockReset();
    vi.mocked(renameCollection).mockReset();
    vi.mocked(deleteCollection).mockReset();
    vi.mocked(assignCollectionToItem).mockReset();
  });

  test("does not expose collection creation in the sidebar", async () => {
    vi.mocked(listItems).mockResolvedValue([]);
    vi.mocked(listCollections).mockResolvedValue([]);
    render(<Library />);

    expect(await within(sidebar()).findByText("Pin a collection to keep it here.")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "New collection" }),
    ).not.toBeInTheDocument();
    const palette = await openJumpPalette("Collections");
    expect(within(palette).getByText("No collections yet.")).toBeInTheDocument();
  });

  test("assigns a collection and browses to only that collection", async () => {
    const other = buildNote({ content: "other note" }, { id: "n2", now: 2 });
    const collection = {
      id: "c1",
      name: "Reading",
      createdAt: 1,
      pinnedItemIds: [],
    };
    const tagged = { ...note, collectionIds: ["c1"], updatedAt: 3 };
    vi.mocked(listItems)
      .mockResolvedValueOnce([note, other])
      .mockResolvedValue([tagged, other]);
    vi.mocked(listCollections)
      .mockResolvedValueOnce([])
      .mockResolvedValue([collection]);
    vi.mocked(createCollection).mockResolvedValue(collection);
    vi.mocked(assignCollectionToItem).mockResolvedValue(tagged);
    render(<Library />);

    await screen.findByRole("listitem", { name: "A persisted note" });
    const noteCard = screen.getByRole("listitem", { name: "A persisted note" }).closest("li")!;
    await clickItemAction("Organize", noteCard);
    fireEvent.change(screen.getByLabelText("Move to collection"), {
      target: { value: "Reading" },
    });
    fireEvent.keyDown(screen.getByLabelText("Move to collection"), { key: "Enter" });

    await waitFor(() => {
      expect(createCollection).toHaveBeenCalledWith({ name: "Reading" });
      expect(assignCollectionToItem).toHaveBeenCalledWith("n1", "c1");
    });
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    await jumpTo("Collections", "Reading");

    expect(screen.getByRole("listitem", { name: "A persisted note" })).toBeInTheDocument();
    expect(screen.queryByRole("listitem", { name: "other note" })).not.toBeInTheDocument();
  });

  test("renames and deletes the selected collection without deleting items", async () => {
    const collection = {
      id: "c1",
      name: "Reading",
      createdAt: 1,
      pinnedItemIds: [],
    };
    const renamed = {
      id: "c1",
      name: "Later",
      createdAt: 1,
      pinnedItemIds: [],
    };
    const tagged = { ...note, collectionIds: ["c1"], updatedAt: 2 };
    const unsorted = { ...note, collectionIds: [], updatedAt: 3 };
    vi.mocked(listItems)
      .mockResolvedValueOnce([tagged])
      .mockResolvedValueOnce([tagged])
      .mockResolvedValue([unsorted]);
    vi.mocked(listCollections)
      .mockResolvedValueOnce([collection])
      .mockResolvedValueOnce([renamed])
      .mockResolvedValue([]);
    vi.mocked(renameCollection).mockResolvedValue(renamed);
    vi.mocked(deleteCollection).mockResolvedValue(undefined);
    render(<Library />);

    await jumpTo("Collections", "Reading");
    const palette = await openJumpPalette("Collections");
    fireEvent.click(within(palette).getByRole("button", { name: "Rename" }));
    fireEvent.change(within(palette).getByLabelText("Collection name"), {
      target: { value: "Later" },
    });
    fireEvent.submit(within(palette).getByLabelText("Collection name").closest("form")!);

    await waitFor(() => {
      expect(renameCollection).toHaveBeenCalledWith("c1", "Later");
    });
    expect(renameCollection).toHaveBeenCalledTimes(1);

    await within(palette).findByRole("heading", { name: "Later" });
    fireEvent.click(within(palette).getByRole("button", { name: "Delete" }));
    expect(screen.getByRole("dialog", { name: "Delete collection?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete collection" }));

    await waitFor(() => {
      expect(deleteCollection).toHaveBeenCalledWith("c1", "unsorted");
    });
    expect(mockNavigation.push).toHaveBeenCalledWith("/", { scroll: false });
    expect(await screen.findByRole("listitem", { name: "A persisted note" })).toBeInTheDocument();
  });

  test("deletes a tag through a centered confirmation", async () => {
    const tag = { id: "t1", name: "inspiration", createdAt: 1 };
    vi.mocked(listItems).mockResolvedValue([{ ...note, tagIds: [tag.id] }]);
    vi.mocked(listTags).mockResolvedValueOnce([tag]).mockResolvedValue([]);
    vi.mocked(deleteTag).mockResolvedValue(undefined);
    render(<Library />);

    await jumpTo("Tags", "inspiration");
    const palette = await openJumpPalette("Tags");
    fireEvent.click(within(palette).getByRole("button", { name: "Delete" }));

    expect(screen.getByRole("dialog", { name: "Delete tag?" })).toHaveTextContent(
      "It will be removed from every item",
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete tag" }));

    await waitFor(() => expect(deleteTag).toHaveBeenCalledWith("t1"));
    expect(mockNavigation.push).toHaveBeenCalledWith("/", { scroll: false });
  });

  test("Unsorted shows items that have no collection", async () => {
    const filed = { ...note, collectionIds: ["c1"] };
    const inbox = buildNote({ content: "captured fast" }, { id: "n2", now: 2 });
    vi.mocked(listItems).mockResolvedValue([filed, inbox]);
    vi.mocked(listCollections).mockResolvedValue([
      { id: "c1", name: "Reading", createdAt: 1, pinnedItemIds: [] },
    ]);
    render(<Library />);

    expect(await screen.findByRole("listitem", { name: "A persisted note" })).toBeInTheDocument();
    expect(screen.getByRole("listitem", { name: "captured fast" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Unsorted" }));

    expect(mockNavigation.push).toHaveBeenCalledWith("/?unsorted=1", {
      scroll: false,
    });
    expect(screen.getByRole("listitem", { name: "captured fast" })).toBeInTheDocument();
    expect(screen.queryByRole("listitem", { name: "A persisted note" })).not.toBeInTheDocument();
  });
});

describe("Library search", () => {
  beforeEach(() => {
    vi.mocked(listItems).mockReset();
    vi.mocked(deleteItem).mockReset();
    vi.mocked(updateNote).mockReset();
    vi.mocked(updateLink).mockReset();
    vi.mocked(listTags).mockReset();
    vi.mocked(listTags).mockResolvedValue([]);
    vi.mocked(createTag).mockReset();
    vi.mocked(assignTagToItem).mockReset();
    vi.mocked(unassignTagFromItem).mockReset();
    vi.mocked(listCollections).mockReset();
    vi.mocked(listCollections).mockResolvedValue([]);
    vi.mocked(createCollection).mockReset();
    vi.mocked(assignCollectionToItem).mockReset();
  });

  test("filters items by title, content, URL, and tag names", async () => {
    const designNote = {
      ...buildNote(
        { content: "A persisted note about Design" },
        { id: "n1", now: 1 },
      ),
      tagIds: ["t1"],
    };
    const otherNote = buildNote(
      { content: "grocery list" },
      { id: "n2", now: 2 },
    );
    const docsLink = buildLink(
      { title: "API Docs", url: "https://example.com/guide" },
      { id: "l1", now: 3 },
    );
    vi.mocked(listItems).mockResolvedValue([designNote, otherNote, docsLink]);
    vi.mocked(listTags).mockResolvedValue([
      { id: "t1", name: "inspiration", createdAt: 1 },
    ]);
    render(<Library />);

    await screen.findByRole("listitem", { name: "A persisted note about Design" });
    fireEvent.change(screen.getByLabelText("Search"), {
      target: { value: "  DESIGN  " },
    });

    expect(screen.getByRole("listitem", { name: "A persisted note about Design" })).toBeInTheDocument();
    expect(screen.queryByRole("listitem", { name: "grocery list" })).not.toBeInTheDocument();
    expect(within(screen.getByRole("main")).queryByRole("link", { name: "API Docs" })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Search"), {
      target: { value: "inspiration" },
    });

    expect(screen.getByRole("listitem", { name: "A persisted note about Design" })).toBeInTheDocument();
    expect(screen.queryByRole("listitem", { name: "grocery list" })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Search"), {
      target: { value: "example.com" },
    });

    expect(screen.getAllByRole("link", { name: "API Docs" })[0]).toHaveAttribute(
      "href",
      "https://example.com/guide",
    );
    expect(
      screen.queryByRole("listitem", { name: "A persisted note about Design" }),
    ).not.toBeInTheDocument();
  });
});

describe("Library view state", () => {
  beforeEach(() => {
    vi.mocked(clearCollectionOnItem).mockReset();
    vi.mocked(getLibraryPreferences).mockResolvedValue({ id: "library", pinnedCollectionIds: [] });
    vi.mocked(listItems).mockReset();
    vi.mocked(deleteItem).mockReset();
    vi.mocked(updateNote).mockReset();
    vi.mocked(updateLink).mockReset();
    vi.mocked(listTags).mockReset();
    vi.mocked(listTags).mockResolvedValue([]);
    vi.mocked(createTag).mockReset();
    vi.mocked(assignTagToItem).mockReset();
    vi.mocked(unassignTagFromItem).mockReset();
    vi.mocked(listCollections).mockReset();
    vi.mocked(listCollections).mockResolvedValue([]);
    vi.mocked(createCollection).mockReset();
    vi.mocked(assignCollectionToItem).mockReset();
  });

  test.each(["", "   "])("hides best match without a search (%j), including inside a collection", async (query) => {
    mockNavigation.searchParams.set("q", query);
    mockNavigation.searchParams.set("sort", "relevance");
    mockNavigation.searchParams.set("collection", "c1");
    vi.mocked(listCollections).mockResolvedValue([
      { id: "c1", name: "Reading", createdAt: 1, pinnedItemIds: [] },
    ]);
    vi.mocked(listItems).mockResolvedValue([{ ...note, collectionIds: ["c1"] }]);
    render(<Library />);

    await screen.findByRole("heading", { name: "Reading", level: 1 });
    fireEvent.click(screen.getByRole("combobox", { name: "Sort library: Newest first" }));
    expect(screen.queryByRole("option", { name: "Best match" })).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Newest first" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("option", { name: "Oldest first" })).toBeInTheDocument();
  });

  test("offers best match during search and falls back to newest after clearing it", async () => {
    vi.mocked(listItems).mockResolvedValue([note]);
    render(<Library />);
    await screen.findByRole("listitem", { name: "A persisted note" });
    const search = screen.getByLabelText("Search");
    fireEvent.change(search, { target: { value: "persisted" } });
    pickTopMenu("Sort library", "Best match");
    expect(screen.getByRole("combobox", { name: "Sort library: Best match" })).toBeInTheDocument();

    fireEvent.change(search, { target: { value: "" } });
    fireEvent.click(screen.getByRole("combobox", { name: "Sort library: Newest first" }));
    expect(screen.queryByRole("option", { name: "Best match" })).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Newest first" })).toHaveAttribute("aria-selected", "true");
  });

  test("writes search and sort into the URL", async () => {
    vi.mocked(listItems).mockResolvedValue([note]);
    render(<Library />);

    await screen.findByRole("listitem", { name: "A persisted note" });
    fireEvent.change(screen.getByLabelText("Search"), {
      target: { value: "persisted" },
    });

    expect(mockNavigation.replace).toHaveBeenCalledWith("/?q=persisted", {
      scroll: false,
    });

    pickTopMenu("Sort library", "Oldest");

    expect(mockNavigation.push).toHaveBeenCalledWith(
      "/?q=persisted&sort=oldest",
      { scroll: false },
    );
  });

  test("toggles list layout with replace and keeps filters", async () => {
    vi.mocked(listItems).mockResolvedValue([note, link]);
    render(<Library />);

    await screen.findByRole("listitem", { name: "A persisted note" });
    fireEvent.click(screen.getByRole("button", { name: "List view" }));
    expect(screen.getByRole("button", { name: "List view" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Grid view" })).toHaveAttribute("aria-pressed", "false");

    expect(mockNavigation.replace).toHaveBeenCalledWith("/?layout=list", {
      scroll: false,
    });
    expect(
      screen.getAllByRole("link", { name: "Open A persisted note" })[0],
    ).toBeInTheDocument();
    expect(screen.getAllByText("A persisted note").length).toBeGreaterThan(0);

    pickTopMenu("Filter by type", "Notes");

    expect(mockNavigation.push).toHaveBeenCalledWith(
      "/?type=note&layout=list",
      { scroll: false },
    );
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Open example.com" })).not.toBeInTheDocument();
    });
    expect(screen.getAllByText("A persisted note").length).toBeGreaterThan(0);
  });

  test("the list column control sits before Preview and preserves its choice in navigation", async () => {
    vi.mocked(listItems).mockResolvedValue([note, link]);
    render(<Library />);
    await screen.findByRole("listitem", { name: "A persisted note" });
    expect(screen.queryByRole("combobox", { name: /^List columns:/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "List view" }));
    const control = screen.getByRole("combobox", { name: "List columns: Auto" });
    expect(control).toHaveClass("size-11");
    expect(control).not.toHaveAttribute("title");
    expect(control.previousElementSibling).toHaveAttribute("aria-label", "Library layout");
    expect(control.compareDocumentPosition(screen.getByRole("button", { name: "Preview" })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    pickTopMenu("List columns", "2 columns");
    expect(mockNavigation.replace).toHaveBeenLastCalledWith("/?layout=list&columns=2", { scroll: false });
    expect(screen.getByRole("list", { name: "Library items" }).style.gridTemplateColumns).toBe("repeat(2, minmax(0, 1fr))");
    pickTopMenu("Filter by type", "Notes");
    expect(mockNavigation.push).toHaveBeenLastCalledWith("/?type=note&layout=list&columns=2", { scroll: false });
    pickTopMenu("List columns", "Auto");
    expect(mockNavigation.replace).toHaveBeenLastCalledWith("/?type=note&layout=list", { scroll: false });
  });

  test("bulk tag dialog applies tags and can remove every selected tag", async () => {
    const tagged = {
      ...buildNote({ content: "one" }, { id: "n1", now: 1 }),
      tagIds: ["t1"],
    };
    const other = buildNote({ content: "two" }, { id: "n2", now: 2 });
    vi.mocked(listItems).mockResolvedValue([tagged, other]);
    vi.mocked(listTags).mockResolvedValue([
      { id: "t1", name: "work", createdAt: 1 },
    ]);
    vi.mocked(createTag).mockResolvedValue({
      id: "t1",
      name: "work",
      createdAt: 1,
    });
    vi.mocked(assignTagToItem).mockResolvedValue(tagged);

    render(<Library />);

    await screen.findByRole("listitem", { name: "one" });
    const [first, second] = screen.getAllByRole("checkbox");
    fireEvent.click(first);
    fireEvent.click(second);
    const bulk = screen.getByRole("region", { name: "Bulk actions" });
    fireEvent.click(within(bulk).getByRole("button", { name: "Selection actions: 2 selected" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Organize" }));
    expect(screen.getByRole("dialog", { name: "Organize 2 selected items" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Add tag to selection"), {
      target: { value: "work" },
    });
    const tagInput = screen.getByLabelText("Add tag to selection");
    expect(screen.getByRole("button", { name: "Apply tag work to all selected items" })).toHaveAttribute("aria-pressed", "mixed");
    fireEvent.keyDown(tagInput, { key: "Enter" });

    await waitFor(() => {
      expect(createTag).toHaveBeenCalledWith({ name: "work" });
    });
    expect(assignTagToItem).toHaveBeenCalledTimes(2);
    expect(assignTagToItem).toHaveBeenCalledWith("n1", "t1");
    expect(assignTagToItem).toHaveBeenCalledWith("n2", "t1");

    fireEvent.click(screen.getByRole("button", { name: "Remove all tags" }));
    await waitFor(() => {
      expect(unassignTagFromItem).toHaveBeenCalledWith("n1", "t1");
    });
    expect(screen.getByRole("dialog", { name: "Organize 2 selected items" })).toBeInTheDocument();
  });

  test.each(["collections", "tags"] as const)("%s actions appear only after selecting an entry", async (view) => {
    vi.mocked(listItems).mockResolvedValue([]);
    vi.mocked(listCollections).mockResolvedValue([
      { id: "c1", name: "First folder", createdAt: 1, pinnedItemIds: [] },
      { id: "c2", name: "Second folder", createdAt: 2, pinnedItemIds: [] },
    ]);
    vi.mocked(listTags).mockResolvedValue([
      { id: "t1", name: "First tag", createdAt: 1 },
      { id: "t2", name: "Second tag", createdAt: 2 },
    ]);
    mockNavigation.replace(`/?${view}=1`);
    render(<Library />);

    const first = await screen.findByRole("checkbox", { name: view === "collections" ? "Select First folder" : "Select First tag" });
    expect(screen.queryByRole("button", { name: "Select all" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Bulk actions" })).not.toBeInTheDocument();
    fireEvent.click(first);
    const bulk = screen.getByRole("region", { name: "Bulk actions" });
    fireEvent.click(within(bulk).getByRole("button", { name: "Selection actions: 1 selected" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Select all" }));
    expect(bulk).toHaveTextContent("2 selected");
    fireEvent.click(within(bulk).getByRole("button", { name: "Selection actions: 2 selected" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Deselect all" }));
    expect(screen.queryByRole("region", { name: "Bulk actions" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Select all" })).not.toBeInTheDocument();
  });

  test("select all and deselect all visible items", async () => {
    const one = buildNote({ content: "one" }, { id: "n1", now: 1 });
    const two = buildNote({ content: "two" }, { id: "n2", now: 2 });
    vi.mocked(listItems).mockResolvedValue([one, two]);

    render(<Library />);

    await screen.findByRole("listitem", { name: "one" });
    expect(screen.queryByRole("button", { name: "Select all" })).not.toBeInTheDocument();
    const [first] = screen.getAllByRole("checkbox");
    fireEvent.click(first);
    const bulk = screen.getByRole("region", { name: "Bulk actions" });
    expect(within(bulk).getByRole("button", { name: "Selection actions: 1 selected" })).toBeInTheDocument();

    fireEvent.click(within(bulk).getByRole("button", { name: "Selection actions: 1 selected" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Select all" }));
    expect(bulk).toHaveTextContent("2 selected");

    fireEvent.click(within(bulk).getByRole("button", { name: "Selection actions: 2 selected" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Deselect all" }));
    expect(screen.queryByText("2 selected")).not.toBeInTheDocument();
  });

  test("card organizer clears membership and stays open with retained tags", async () => {
    const note = { ...buildNote({ content: "A persisted note" }, { id: "n1", now: 1 }), collectionIds: ["c1"], tagIds: ["t1"] };
    const cleared = { ...note, collectionIds: [], updatedAt: 2 };
    vi.mocked(listItems).mockResolvedValue([note]);
    vi.mocked(listTags).mockResolvedValue([{ id: "t1", name: "Reference", createdAt: 1 }]);
    vi.mocked(listCollections).mockResolvedValue([{ id: "c1", name: "Reading", createdAt: 1, pinnedItemIds: [] }]);
    vi.mocked(clearCollectionOnItem).mockReset().mockImplementation(async () => {
      vi.mocked(listItems).mockResolvedValue([cleared]);
      return cleared;
    });
    render(<Library />);
    await screen.findByRole("listitem", { name: "A persisted note" });
    await clickItemAction("Organize");
    fireEvent.click(screen.getByRole("button", { name: "Unsorted" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Unsorted" })).toHaveAttribute("aria-pressed", "true"));
    expect(screen.getByRole("dialog")).toHaveTextContent("Reference");
    expect(clearCollectionOnItem).toHaveBeenCalledExactlyOnceWith("n1");
    expect(createCollection).not.toHaveBeenCalled();
  });

  test.each([false, true])("bulk Unsorted includes hidden selection unless cleared first, clear hidden=%s", async (clearHidden) => {
    const one = { ...buildNote({ content: "one" }, { id: "n1", now: 1 }), collectionIds: ["c"], tagIds: ["t"] };
    const two = { ...buildLink({ url: "https://example.com", title: "two" }, { id: "l2", now: 1 }), collectionIds: ["c"], tagIds: ["t"] };
    vi.mocked(listItems).mockResolvedValue([one, two]);
    vi.mocked(listCollections).mockResolvedValue([{ id: "c", name: "Reading", createdAt: 1, pinnedItemIds: [] }]);
    vi.mocked(clearCollectionsOnItems).mockReset().mockRejectedValueOnce(new Error("failed")).mockImplementationOnce(async ids => {
      vi.mocked(listItems).mockResolvedValue([one, two].map(item => ids.includes(item.id) ? { ...item, collectionIds: [] } : item));
      return ids;
    });
    render(<Library />);
    await screen.findByRole("listitem", { name: "one" });
    for (const checkbox of screen.getAllByRole("checkbox")) fireEvent.click(checkbox);
    fireEvent.change(screen.getByRole("searchbox", { name: "Search" }), { target: { value: "one" } });
    const bulk = screen.getByRole("region", { name: "Bulk actions" });
    expect(bulk).toHaveTextContent("1 hidden");
    fireEvent.click(within(bulk).getByRole("button", { name: "Selection actions: 2 selected" }));
    if (clearHidden) {
      fireEvent.click(screen.getByRole("menuitem", { name: "Clear hidden selection" }));
      fireEvent.click(within(bulk).getByRole("button", { name: "Selection actions: 1 selected" }));
    }
    fireEvent.click(screen.getByRole("menuitem", { name: "Organize" }));
    fireEvent.click(screen.getByRole("button", { name: "Unsorted" }));
    expect(screen.getByRole("button", { name: "Unsorted" })).toBeDisabled();
    expect(await screen.findByText("Couldn't move the selection to Unsorted.")).toBeVisible();
    const before = vi.mocked(listItems).mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "Unsorted" }));
    await waitFor(() => expect(listItems).toHaveBeenCalledTimes(before + 1));
    expect(clearCollectionsOnItems).toHaveBeenLastCalledWith(clearHidden ? ["n1"] : ["n1", "l2"]);
    expect(screen.getByRole("dialog")).toHaveAccessibleName(`Organize ${clearHidden ? "1 selected item" : "2 selected items"}`);
    expect(clearCollectionOnItem).not.toHaveBeenCalled();
  });

  test.each([false, true])("Trash restores the live selection after narrowing search, clear hidden=%s", async (clearHidden) => {
    const one = { ...buildNote({ content: "one" }, { id: "trash-one", now: 1 }), deletedAt: 2 };
    const two = { ...buildNote({ content: "two" }, { id: "trash-two", now: 1 }), deletedAt: 2 };
    vi.mocked(listItems).mockResolvedValue([]);
    vi.mocked(listTrashedItems).mockResolvedValue([one, two]);
    vi.mocked(restoreItems).mockImplementation(async (ids) => {
      vi.mocked(listTrashedItems).mockResolvedValue([one, two].filter((item) => !ids.includes(item.id)));
      return ids;
    });
    mockNavigation.replace("/?trash=1");
    render(<Library />);
    await screen.findByRole("listitem", { name: "one" });
    for (const checkbox of screen.getAllByRole("checkbox")) fireEvent.click(checkbox);
    fireEvent.change(screen.getByRole("searchbox", { name: "Search" }), { target: { value: "one" } });
    const bulk = screen.getByRole("region", { name: "Bulk actions" });
    expect(bulk).toHaveTextContent("2 selected");
    expect(bulk).toHaveTextContent("1 hidden");
    fireEvent.click(within(bulk).getByRole("button", { name: "Selection actions: 2 selected" }));
    if (clearHidden) {
      fireEvent.click(screen.getByRole("menuitem", { name: "Clear hidden selection" }));
      expect(bulk).toHaveTextContent("1 selected");
      fireEvent.click(within(bulk).getByRole("button", { name: "Selection actions: 1 selected" }));
    }
    fireEvent.click(screen.getByRole("menuitem", { name: "Restore selected" }));
    await screen.findByText(`${clearHidden ? 1 : 2} item${clearHidden ? "" : "s"} restored to your library.`);
    expect(restoreItems).toHaveBeenLastCalledWith(clearHidden ? [one.id] : [one.id, two.id]);
    await waitFor(() => expect(screen.queryByRole("region", { name: "Bulk actions" })).not.toBeInTheDocument());
    vi.mocked(listTrashedItems).mockResolvedValue([]);
  });

  test("search keeps hidden selections until Clear hidden removes only those IDs", async () => {
    vi.mocked(getLibraryPreferences).mockResolvedValue({ id: "library", pinnedCollectionIds: [] });
    const one = buildNote({ content: "one" }, { id: "n1", now: 1 });
    const two = buildNote({ content: "two" }, { id: "n2", now: 2 });
    vi.mocked(listItems).mockResolvedValue([one, two]);
    render(<Library />);
    await screen.findByRole("listitem", { name: "one" });
    for (const checkbox of screen.getAllByRole("checkbox")) fireEvent.click(checkbox);
    fireEvent.change(screen.getByRole("searchbox", { name: "Search" }), { target: { value: "one" } });
    const bulk = screen.getByRole("region", { name: "Bulk actions" });
    expect(bulk).toHaveTextContent("2 selected");
    expect(bulk).toHaveTextContent("1 hidden");
    fireEvent.click(within(bulk).getByRole("button", { name: "Selection actions: 2 selected" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Clear hidden selection" }));
    expect(bulk).toHaveTextContent("1 selected");
    fireEvent.change(screen.getByRole("searchbox", { name: "Search" }), { target: { value: "" } });
    expect(screen.getByRole("checkbox", { name: "Select one" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Select two" })).not.toBeChecked();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select two" }));
    fireEvent.change(screen.getByRole("searchbox", { name: "Search" }), { target: { value: "one" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Select one" }));
    fireEvent.click(within(bulk).getByRole("button", { name: "Selection actions: 1 selected" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Select all" }));
    fireEvent.change(screen.getByRole("searchbox", { name: "Search" }), { target: { value: "" } });
    expect(screen.getByRole("checkbox", { name: "Select one" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Select two" })).not.toBeChecked();
  });

  test("Trash confirmation keeps its targets and hidden count after a reload changes selection", async () => {
    vi.mocked(getLibraryPreferences).mockResolvedValue({ id: "library", pinnedCollectionIds: [] });
    const one = buildNote({ content: "one" }, { id: "n1", now: 1 });
    const two = buildNote({ content: "two" }, { id: "n2", now: 2 });
    vi.mocked(listItems).mockResolvedValue([one, two]);
    vi.mocked(deleteItem).mockResolvedValue(undefined);
    render(<Library />);
    await screen.findByRole("listitem", { name: "one" });
    for (const checkbox of screen.getAllByRole("checkbox")) fireEvent.click(checkbox);
    fireEvent.change(screen.getByRole("searchbox", { name: "Search" }), { target: { value: "one" } });
    fireEvent.click(screen.getByRole("button", { name: "Selection actions: 2 selected" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Move to Trash" }));
    const dialog = screen.getByRole("dialog", { name: "Move 2 selected items to Trash" });
    expect(dialog).toHaveTextContent("1 selected item is hidden");
    vi.mocked(listItems).mockResolvedValue([one]);
    window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
    await waitFor(() => expect(screen.getByRole("region", { name: "Bulk actions", hidden: true })).toHaveTextContent("1 selected"));
    expect(dialog).toHaveTextContent("Move 2 items to Trash");
    expect(dialog).toHaveTextContent("1 selected item is hidden");
    fireEvent.click(within(dialog).getByRole("button", { name: "Move to Trash" }));
    await waitFor(() => expect(deleteItem).toHaveBeenCalledTimes(2));
    expect(vi.mocked(deleteItem).mock.calls.map(([id]) => id)).toEqual(expect.arrayContaining(["n1", "n2"]));
  });

  test("clear selection with Escape when inspect is closed", async () => {
    vi.mocked(listItems).mockResolvedValue([note]);
    render(<Library />);

    await screen.findByRole("listitem", { name: "A persisted note" });
    const [checkbox] = screen.getAllByRole("checkbox");
    fireEvent.click(checkbox);
    expect(screen.getByRole("region", { name: "Bulk actions" })).toHaveTextContent("1 selected");

    fireEvent.keyDown(window, { key: "Escape" });

    expect(screen.queryByText("1 selected")).not.toBeInTheDocument();
  });

  test("drops an item onto a collection to move it", async () => {
    const movable = buildNote({ content: "move me" }, { id: "n1", now: 1 });
    const collection = {
      id: "c1",
      name: "Reading",
      createdAt: 1,
      pinnedItemIds: [],
    };
    vi.mocked(listItems).mockResolvedValue([movable]);
    vi.mocked(listCollections).mockResolvedValue([collection]);
    vi.mocked(getLibraryPreferences).mockResolvedValue({ id: "library", pinnedCollectionIds: ["c1"] });
    vi.mocked(assignCollectionToItem).mockResolvedValue({
      ...movable,
      collectionIds: ["c1"],
      updatedAt: 2,
    });

    render(<Library />);
    await screen.findByRole("listitem", { name: "move me" });

    const dataTransfer = {
      dropEffect: "none" as const,
      effectAllowed: "none" as const,
      types: [] as string[],
      _store: {} as Record<string, string>,
      setData(type: string, value: string) {
        this._store[type] = value;
        this.types = Object.keys(this._store);
      },
      getData(type: string) {
        return this._store[type] ?? "";
      },
    };

    fireEvent.dragStart(screen.getByRole("listitem"), { dataTransfer });
    const target = await within(sidebar()).findByRole("button", { name: "Reading" });
    fireEvent.dragOver(target, { dataTransfer });
    fireEvent.drop(target, { dataTransfer });

    await waitFor(() => {
      expect(assignCollectionToItem).toHaveBeenCalledWith("n1", "c1");
    });
  });

  test("drops a selection onto a collection", async () => {
    const first = buildNote({ content: "one" }, { id: "n1", now: 1 });
    const second = buildNote({ content: "two" }, { id: "n2", now: 2 });
    const collection = {
      id: "c1",
      name: "Reading",
      createdAt: 1,
      pinnedItemIds: [],
    };
    vi.mocked(listItems).mockResolvedValue([first, second]);
    vi.mocked(listCollections).mockResolvedValue([collection]);
    vi.mocked(getLibraryPreferences).mockResolvedValue({ id: "library", pinnedCollectionIds: ["c1"] });
    vi.mocked(assignCollectionToItem).mockImplementation(async (id) => {
      const item = id === "n1" ? first : second;
      return { ...item, collectionIds: ["c1"], updatedAt: 3 };
    });

    render(<Library />);
    await screen.findByRole("listitem", { name: "one" });

    const dataTransfer = {
      dropEffect: "none" as const,
      effectAllowed: "none" as const,
      types: [LIBRARY_ITEM_DRAG_MIME],
      getData(type: string) {
        if (type === LIBRARY_ITEM_DRAG_MIME) {
          return encodeLibraryDragIds(["n1", "n2"]);
        }
        return "";
      },
      setData() {},
    };

    const target = await within(sidebar()).findByRole("button", { name: "Reading" });
    fireEvent.drop(target, { dataTransfer });

    await waitFor(() => {
      expect(assignCollectionToItem).toHaveBeenCalledTimes(2);
    });
  });

  test("pins an item when browsing a collection", async () => {
    const pinnedNote = buildNote({ content: "pin me" }, { id: "n1", now: 1 });
    const collection = {
      id: "c1",
      name: "Reading",
      createdAt: 1,
      pinnedItemIds: [],
    };
    vi.mocked(listItems).mockResolvedValue([
      { ...pinnedNote, collectionIds: ["c1"] },
    ]);
    vi.mocked(listCollections).mockResolvedValue([collection]);
    vi.mocked(pinItemInCollection).mockResolvedValue({
      ...collection,
      pinnedItemIds: ["n1"],
    });

    mockNavigation.replace("/?collection=c1");
    render(<Library />);

    await screen.findByRole("listitem", { name: "pin me" });
    await clickItemAction("Pin");

    await waitFor(() => {
      expect(pinItemInCollection).toHaveBeenCalledWith("c1", "n1");
    });
  });

  test("sorts visible items oldest first", async () => {
    const older = buildNote({ content: "older note" }, { id: "n1", now: 1 });
    const newer = buildNote({ content: "newer note" }, { id: "n2", now: 2 });
    vi.mocked(listItems).mockResolvedValue([newer, older]);
    render(<Library />);

    await screen.findByRole("listitem", { name: "newer note" });
    pickTopMenu("Sort library", "Oldest");

    const texts = screen
      .getAllByRole("listitem")
      .map((item) => item.textContent ?? "");
    const olderIndex = texts.findIndex((text) => text.includes("older note"));
    const newerIndex = texts.findIndex((text) => text.includes("newer note"));
    expect(olderIndex).toBeGreaterThanOrEqual(0);
    expect(newerIndex).toBeGreaterThanOrEqual(0);
    expect(olderIndex).toBeLessThan(newerIndex);
  });
});

describe("Library inspect", () => {
  beforeEach(() => {
    vi.mocked(listItems).mockReset();
    vi.mocked(deleteItem).mockReset();
    vi.mocked(updateNote).mockReset();
    vi.mocked(updateLink).mockReset();
    vi.mocked(listTags).mockReset();
    vi.mocked(listTags).mockResolvedValue([]);
    vi.mocked(createTag).mockReset();
    vi.mocked(assignTagToItem).mockReset();
    vi.mocked(unassignTagFromItem).mockReset();
    vi.mocked(listCollections).mockReset();
    vi.mocked(listCollections).mockResolvedValue([]);
    vi.mocked(createCollection).mockReset();
    vi.mocked(assignCollectionToItem).mockReset();
  });

  test("legacy item details open the shared organizer instead of separate add forms", async () => {
    const link = buildLink({ title: "Reference link", url: "https://example.com" }, { id: "legacy-link", now: 1 });
    vi.mocked(listItems).mockResolvedValue([link]);
    mockNavigation.push("/?item=legacy-link");
    render(<Library />);
    const detail = await screen.findByRole("dialog", { name: "Reference link" });
    expect(within(detail).queryByRole("combobox")).not.toBeInTheDocument();
    fireEvent.click(within(detail).getByRole("button", { name: "Organize" }));
    const organizer = await screen.findByRole("dialog", { name: "Organize Reference link" });
    expect(within(organizer).getByRole("textbox", { name: "Add tag" })).toBeVisible();
    expect(within(organizer).getByRole("textbox", { name: "Move to collection" })).toBeVisible();
    fireEvent.click(within(organizer).getByRole("button", { name: "Done" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Organize Reference link" })).not.toBeInTheDocument());
    expect(detail).toBeVisible();
  });

  test("toolbar and item menus share a preview of the current results", async () => {
    const one = buildNote({ title: "Alpha", content: "First body" }, { id: "alpha", now: 3 });
    const two = buildNote({ title: "Beta", content: "Second body" }, { id: "beta", now: 2 });
    vi.mocked(listItems).mockResolvedValue([one, two]);
    render(<Library />);
    await screen.findByRole("listitem", { name: "Alpha" });
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    const dialog = await screen.findByRole("dialog", { name: "Alpha" });
    expect(dialog).toHaveTextContent("First body");
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    const beta = screen.getByRole("listitem", { name: "Beta" });
    fireEvent.click(within(beta).getByRole("button", { name: "Actions for Beta" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Preview" }));
    expect(await screen.findByRole("dialog", { name: "Beta" })).toHaveTextContent("Second body");
  });

  test("preview entry is disabled for empty results and absent from overview and Trash", async () => {
    vi.mocked(listItems).mockResolvedValue([]);
    render(<Library />);
    await screen.findByRole("heading", { name: "Start your library" });
    expect(screen.getByRole("button", { name: "Preview" })).toBeDisabled();
    fireEvent.click(within(await openJumpPalette("Collections")).getByRole("button", { name: "All collections" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Preview" })).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Trash" }));
    await screen.findByText("Trash is empty.");
    expect(screen.queryByRole("button", { name: "Preview" })).not.toBeInTheDocument();
  });

  test("links from the note card to its page", async () => {
    vi.mocked(listItems).mockResolvedValue([note]);
    render(<Library />);

    expect(await screen.findByRole("link", { name: /A persisted note/ })).toHaveAttribute("href", "/items/n1?from=%2F");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("opens an image on its own page and keeps the current Library view", async () => {
    const image = buildImage({ assetId: "a1" }, { id: "i1", now: 1 });
    vi.mocked(listItems).mockResolvedValue([image]);
    mockNavigation.push("/?layout=list");
    mockNavigation.push.mockClear();

    render(<Library />);
    const imageLinks = await screen.findAllByRole("link", { name: "Open Image" });
    expect(imageLinks).toHaveLength(2);
    for (const link of imageLinks) expect(link).toHaveAttribute("href", "/items/i1?from=%2F%3Flayout%3Dlist");
    const row = imageLinks[0].closest(".library-list-row");
    expect(row?.querySelector(".library-list-thumbnail .library-item-type-badge")).toBeNull();
    expect(row?.querySelector(".library-list-secondary .library-list-type-icon")).toHaveAttribute("aria-label", "Image");
    expect(screen.queryByRole("dialog", { name: "Image" })).not.toBeInTheDocument();
  });

  test("list rows remain connected and positioned after library rerenders and fast scroll jumps", async () => {
    const height = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
      return this.hasAttribute("data-index") ? 64 : 600;
    });
    const width = vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(1000);
    try {
      const items = Array.from({ length: 1000 }, (_, index) => buildNote({ title: `Scroll row ${index}`, content: "Saved text" }, { id: `scroll-${index}`, now: index + 1 }));
      vi.mocked(listItems).mockResolvedValue(items);
      vi.mocked(getLibraryPreferences).mockResolvedValue({ id: "library", pinnedCollectionIds: [] });
      mockNavigation.push("/?layout=list");
      const { container, rerender } = render(<Library />);
      await waitFor(() => expect(container.querySelector("[data-index]"), container.querySelector("ul.library-list")?.outerHTML ?? "No library list").not.toBeNull());
      const list = screen.getByRole("list", { name: "Library items" });
      const viewport = list.closest<HTMLElement>('[data-slot="scroll-area-viewport"]')!;
      rerender(<Library />);
      for (const offset of [680 * 70, 680 * 90, 680 * 18, 680 * 40, 0]) {
        act(() => { viewport.scrollTop = offset; viewport.dispatchEvent(new Event("scroll")); });
        const rows = Array.from(container.querySelectorAll<HTMLElement>("[data-index]"));
        expect(rows.some(row => {
          const start = Number(row.style.transform.match(/, ([\d.]+)px,/)?.[1]);
          return start < offset + 600 && start + 64 > offset;
        })).toBe(true);
        expect(rows.length).toBeLessThan(40);
      }
    } finally { height.mockRestore(); width.mockRestore(); }
  });

});
