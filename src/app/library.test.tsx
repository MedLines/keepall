import { note, link, clickItemAction, sidebar, openJumpPalette } from "./library-test-helpers";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { buildLink, LinkValidationError } from "@/domain/link";
import { buildImage } from "@/domain/image";
import { buildNote, NoteValidationError } from "@/domain/note";
import {
  assignCollectionToItem,
  assignTagToItem,
  appendImageAssetsToItem,
  deleteItem,
  listItems,
  listTrashedItems,
  restoreItems,
  unassignTagFromItem,
  updateLink,
  saveNoteWithImages,
} from "@/persistence/items";
import {
  createCollection,
  listCollections,
  pinItemInCollection,
  unpinItemInCollection,
} from "@/persistence/collections";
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
import type { Item } from "@/domain/item";
import { isolate } from "@/i18n/bidi";

describe("Library", () => {
  beforeEach(() => {
    vi.mocked(listItems).mockReset();
    vi.mocked(deleteItem).mockReset();
    vi.mocked(saveNoteWithImages).mockReset();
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
    expect(screen.getByRole("button", { name: "Import your bookmarks" })).toBeVisible();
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

    expect(saveNoteWithImages).not.toHaveBeenCalled();
  });

  test("cancel edit restores the original content", async () => {
    vi.mocked(listItems).mockResolvedValue([note]);
    render(<Library />);

    await clickItemAction("Edit");
    fireEvent.change(screen.getByLabelText("Note content"), {
      target: { value: "changed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Cancel edit" }));

    expect(saveNoteWithImages).not.toHaveBeenCalled();
    expect(screen.getByRole("listitem", { name: "A persisted note" })).toBeInTheDocument();
  });

  test("save note edit persists new content", async () => {
    const updated = { ...note, content: "changed", updatedAt: 2 };
    vi.mocked(listItems)
      .mockResolvedValueOnce([note])
      .mockResolvedValue([updated]);
    vi.mocked(saveNoteWithImages).mockResolvedValue(updated);
    render(<Library />);

    await clickItemAction("Edit");
    fireEvent.change(screen.getByLabelText("Note content"), {
      target: { value: "changed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));

    await waitFor(() => {
      expect(saveNoteWithImages).toHaveBeenCalledWith("n1", { content: "changed", format: "plain" }, [], { content: note.content, format: "plain" });
    });
    expect(await screen.findByRole("listitem", { name: "changed" })).toBeInTheDocument();
  });

  test("opens a Markdown note on its own page", async () => {
    const markdown = buildNote(
      { content: "# Card study\n\n- Check corners", format: "markdown" },
      { id: "n-md", now: 1 },
    );
    vi.mocked(listItems).mockResolvedValue([markdown]);
    vi.mocked(saveNoteWithImages).mockResolvedValue(markdown);
    render(<Library />);

    expect(await screen.findByRole("link", { name: /Card study/ })).toHaveAttribute("href", "/items/n-md?from=%2F");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("Ctrl+Enter saves a note edit from the textarea", async () => {
    const updated = { ...note, content: "from shortcut", updatedAt: 2 };
    vi.mocked(listItems)
      .mockResolvedValueOnce([note])
      .mockResolvedValue([updated]);
    vi.mocked(saveNoteWithImages).mockResolvedValue(updated);
    render(<Library />);

    await clickItemAction("Edit");
    const field = screen.getByLabelText("Note content");
    fireEvent.change(field, { target: { value: "from shortcut" } });
    fireEvent.keyDown(field, { key: "Enter", ctrlKey: true });

    await waitFor(() => {
      expect(saveNoteWithImages).toHaveBeenCalledWith("n1", {
        content: "from shortcut",
        format: "plain",
      }, [], { content: note.content, format: "plain" });
    });
  });

  test("empty note edit shows a validation alert", async () => {
    vi.mocked(listItems).mockResolvedValue([note]);
    vi.mocked(saveNoteWithImages).mockRejectedValue(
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
