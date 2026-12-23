import { note, clickItemAction, openJumpPalette, deferred } from "./library-test-helpers";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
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
import { createCollection, listCollections } from "@/persistence/collections";
import { createTag, listTags } from "@/persistence/tags";
import { getLibraryPreferences } from "@/persistence/library-preferences";
import { mockNavigation } from "../../vitest.setup";
import { Library } from "./library";

describe("Library pending mutations", () => {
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

  test("does not start a second note save while one is pending", async () => {
    const hold = deferred<typeof note>();
    vi.mocked(listItems).mockResolvedValue([note]);
    vi.mocked(saveNoteWithImages).mockReturnValue(hold.promise);
    render(<Library />);

    await clickItemAction("Edit");
    fireEvent.change(screen.getByLabelText("Note content"), {
      target: { value: "changed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    fireEvent.click(await screen.findByRole("button", { name: "Saving…" }));

    expect(saveNoteWithImages).toHaveBeenCalledTimes(1);
    hold.resolve({ ...note, content: "changed", updatedAt: 2 });
  });

  test("keeps the draft and shows an error when a pending save fails", async () => {
    const hold = deferred<typeof note>();
    vi.mocked(listItems).mockResolvedValue([note]);
    vi.mocked(saveNoteWithImages).mockReturnValue(hold.promise);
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
    vi.mocked(saveNoteWithImages).mockReturnValue(hold.promise);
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
    vi.mocked(saveNoteWithImages).mockReturnValue(hold.promise);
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
