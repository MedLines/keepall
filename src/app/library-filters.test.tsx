import { pickTopMenu, note, clickItemAction, sidebar, openJumpPalette, jumpTo } from "./library-test-helpers";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { buildLink } from "@/domain/link";
import { buildNote } from "@/domain/note";
import {
  assignCollectionToItem,
  assignTagToItem,
  deleteItem,
  listItems,
  unassignTagFromItem,
  updateLink,
  saveNoteWithImages,
} from "@/persistence/items";
import {
  createCollection,
  listCollections,
  renameCollection,
  deleteCollection,
} from "@/persistence/collections";
import { createTag, deleteTag, listTags } from "@/persistence/tags";
import { mockNavigation } from "../../vitest.setup";
import { Library } from "./library";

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
