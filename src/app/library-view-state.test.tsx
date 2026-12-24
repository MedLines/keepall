import { pickTopMenu, note, link, clickItemAction, sidebar, openJumpPalette } from "./library-test-helpers";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { buildLink } from "@/domain/link";
import { buildImage } from "@/domain/image";
import { buildNote } from "@/domain/note";
import {
  clearCollectionsOnItems,
  clearCollectionOnItem,
  assignCollectionToItem,
  assignTagToItem,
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
} from "@/persistence/collections";
import { createTag, listTags } from "@/persistence/tags";
import { getLibraryPreferences } from "@/persistence/library-preferences";
import { mockNavigation } from "../../vitest.setup";
import { ITEMS_CHANGED_EVENT } from "./items-events";
import { Library } from "./library";
import { UNDO_NOTICE_TIMEOUT_MS } from "./undo-notice";
import { encodeLibraryDragIds, LIBRARY_ITEM_DRAG_MIME } from "./library-drag";

describe("Library view state", () => {
  beforeEach(() => {
    vi.mocked(clearCollectionOnItem).mockReset();
    vi.mocked(getLibraryPreferences).mockResolvedValue({ id: "library", pinnedCollectionIds: [] });
    vi.mocked(listItems).mockReset();
    vi.mocked(deleteItem).mockReset();
    vi.mocked(saveNoteWithImages).mockReset();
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

  test("clear selection with Escape", async () => {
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

  describe("a pin that fails from the card menu", () => {
    async function openCollection() {
      const items = ["n1", "n2"].map((id) => ({ ...buildNote({ title: id, content: id }, { id, now: 1 }), collectionIds: ["c1"] }));
      vi.mocked(listItems).mockResolvedValue(items);
      vi.mocked(listCollections).mockResolvedValue([{ id: "c1", name: "Inspo", createdAt: 1, pinnedItemIds: [] }]);
      // Cleared, because calls from earlier tests stay on the mock and would answer the wait for this test's call.
      vi.mocked(pinItemInCollection).mockClear().mockRejectedValue(new Error("Storage is busy"));
      mockNavigation.push("/?collection=c1");
      render(<Library />);
      return screen.findByRole("listitem", { name: "n1" });
    }

    test("is announced in the top bar and can be dismissed", async () => {
      await clickItemAction("Pin", await openCollection());
      const message = await screen.findByText("Couldn't update pin.");
      expect(message).toHaveAttribute("role", "status");
      expect(screen.getByRole("banner")).toContainElement(message);
      fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
      expect(screen.queryByText("Couldn't update pin.")).not.toBeInTheDocument();
    });

    test("withdraws by itself", async () => {
      const card = await openCollection();
      vi.useFakeTimers({ shouldAdvanceTime: true });
      try {
        await clickItemAction("Pin", card);
        await screen.findByText("Couldn't update pin.");
        await act(() => vi.advanceTimersByTimeAsync(UNDO_NOTICE_TIMEOUT_MS + 200));
        expect(screen.queryByText("Couldn't update pin.")).not.toBeInTheDocument();
      } finally {
        vi.useRealTimers();
      }
    });

    test("waits for an Undo offer instead of taking its place", async () => {
      const card = await openCollection();
      vi.mocked(deleteItem).mockResolvedValue(undefined);
      await clickItemAction("Move to Trash", screen.getByRole("listitem", { name: "n2" }));
      const undo = await screen.findByRole("button", { name: /^Undo/ });
      // Focus holds the offer open, so its own timer can't end it during the test.
      fireEvent.focusIn(undo);
      // The trashed note's menu is still closing on a slow machine, and its own Pin would take the click.
      await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
      await clickItemAction("Pin", card);
      await waitFor(() => expect(pinItemInCollection).toHaveBeenCalled());
      await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
      expect(undo).toBeInTheDocument();
      expect(screen.queryByText("Couldn't update pin.")).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Dismiss Trash notice" }));
      expect(screen.getByText("Couldn't update pin.")).toBeInTheDocument();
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
    vi.mocked(saveNoteWithImages).mockReset();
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
