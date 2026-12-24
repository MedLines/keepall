import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import Dexie from "dexie";
import { afterEach, describe, expect, test, vi } from "vitest";
import { mockNavigation } from "../../vitest.setup";
import { assignTagToItem, createNote, deleteItem, getItem, saveNoteWithImages, updateNote } from "@/persistence/items";
import { getAsset } from "@/persistence/assets";
import { noteImageAssetIds } from "@/domain/note";
import { getDb } from "@/persistence/db";
import { createTag } from "@/persistence/tags";
import { ITEMS_CHANGED_EVENT } from "./items-events";
import { NoteItemPage } from "./note-item-page";

// These tests run against the real (fake-indexeddb) store: a direct persistence call stands in for another tab
// or an agent, which this page only hears about when it regains focus.

const LIST = "- [ ] Milk\n- [ ] Bread\n- [ ] Eggs\n- [ ] Rice\n- [ ] Tea";

async function storedContent(id: string) {
  const item = await getItem(id);
  return item?.type === "note" ? item.content : null;
}

async function openNote(content: string, format: "plain" | "markdown" = "markdown") {
  const note = await createNote({ content, format });
  const view = render(<NoteItemPage itemId={note.id} returnHref="/" />);
  await screen.findByRole("button", { name: "Edit note" });
  return { note, ...view };
}

const box = (name: string) => screen.getByRole("checkbox", { name });
const field = () => screen.getByRole("textbox", { name: "Note content" });

/** Holds the page's next read of the note until released, with the value the store had when it was asked. */
function holdNextRead() {
  const table = getDb().items;
  const get = table.get.bind(table);
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let held = false;
  vi.spyOn(table, "get").mockImplementation(((key: string) => {
    if (held || Dexie.currentTransaction) return get(key);
    held = true;
    return get(key).then(async (row) => { await gate; return row; });
  }) as typeof table.get);
  return { release: () => release(), started: () => held };
}

afterEach(() => { vi.restoreAllMocks(); });

describe("ticking a checklist box", () => {
  test("keeps a paragraph and an image added elsewhere since the note was opened", async () => {
    const { note } = await openNote(LIST);
    const saved = await saveNoteWithImages(note.id, { content: `${LIST}\n\nAdded elsewhere.\n\n![Image](keepall-image:new)` },
      [{ id: "new", bytes: new Uint8Array([1, 2, 3]), mimeType: "image/png" }]);
    const [assetId] = noteImageAssetIds(saved.content);

    fireEvent.click(box("Bread"));
    expect(box("Bread")).toBeChecked();

    await waitFor(async () => expect(await storedContent(note.id)).toBe(saved.content.replace("[ ] Bread", "[x] Bread")));
    expect(await getAsset(assetId)).toBeDefined();
    expect(await screen.findByText("Added elsewhere.")).toBeVisible();
    expect(box("Bread")).toBeChecked();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("lands five quick ticks in order, also after an edit elsewhere", async () => {
    const { note } = await openNote(LIST);
    await updateNote(note.id, { content: `Shopping\n\n${LIST}` });
    for (const name of ["Milk", "Bread", "Eggs", "Rice", "Tea"]) {
      fireEvent.click(box(name));
      expect(box(name)).toBeChecked();
    }
    await waitFor(async () => expect(await storedContent(note.id)).toBe(`Shopping\n\n${LIST.replaceAll("[ ]", "[x]")}`));
    expect(await screen.findByText("Shopping")).toBeVisible();
    for (const name of ["Milk", "Bread", "Eggs", "Rice", "Tea"]) expect(box(name)).toBeChecked();
  });

  test("lands five quick ticks in a note stored with Windows line breaks", async () => {
    const { note } = await openNote(LIST.replaceAll("\n", "\r\n"));
    for (const name of ["Milk", "Bread", "Eggs", "Rice", "Tea"]) fireEvent.click(box(name));
    await waitFor(async () => expect(await storedContent(note.id)).toBe(LIST.replaceAll("[ ]", "[x]")));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("saves nothing and asks for another tick when the task was reworded elsewhere", async () => {
    const { note } = await openNote(LIST);
    const newer = LIST.replace("Bread", "Sourdough");
    await updateNote(note.id, { content: newer });

    fireEvent.click(box("Bread"));

    expect(await screen.findByRole("alert")).toHaveTextContent("This note changed somewhere else, so your tick wasn't saved. Tick it again.");
    expect(await screen.findByRole("checkbox", { name: "Sourdough" })).not.toBeChecked();
    expect(screen.queryByRole("checkbox", { name: "Bread" })).not.toBeInTheDocument();
    expect(await storedContent(note.id)).toBe(newer);
  });

  test("is not undone by a reload that started before it", async () => {
    const { note } = await openNote(LIST);
    const read = holdNextRead();
    fireEvent.focus(window);
    expect(read.started()).toBe(true);
    fireEvent.click(box("Milk"));
    await waitFor(async () => expect(await storedContent(note.id)).toContain("[x] Milk"));
    await act(async () => { read.release(); });
    expect(box("Milk")).toBeChecked();
  });

  test("is part of the text an editor opened right after it starts from", async () => {
    const { note } = await openNote(LIST);
    fireEvent.click(box("Milk"));
    fireEvent.click(screen.getByRole("button", { name: "Edit note" }));
    fireEvent.change(field(), { target: { value: `${LIST.replace("[ ] Milk", "[x] Milk")}\n\nMore` } });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(await storedContent(note.id)).toBe(`${LIST.replace("[ ] Milk", "[x] Milk")}\n\nMore`);
  });
});

describe("reloading an open note", () => {
  test.each([
    ["window focus", () => fireEvent.focus(window)],
    ["the tab becoming visible", () => fireEvent(document, new Event("visibilitychange"))],
    ["a library change", () => fireEvent(window, new Event(ITEMS_CHANGED_EVENT))],
  ])("shows text saved elsewhere on %s, without a loading state", async (_name, trigger) => {
    const { note } = await openNote("First version");
    await updateNote(note.id, { content: "Second version" });
    const page = screen.getByTestId("item-page-scroll");
    trigger();
    expect(screen.getByText("First version")).toBeVisible();
    expect(await screen.findByText("Second version")).toBeVisible();
    expect(screen.getByTestId("item-page-scroll")).toBe(page);
  });

  test("shows the not-found state when the note was moved to Trash elsewhere", async () => {
    const { note } = await openNote("Gone soon");
    await deleteItem(note.id);
    fireEvent.focus(window);
    expect(await screen.findByText("Note not found.")).toBeVisible();
  });

  test("keeps the note on screen when a reload fails", async () => {
    await openNote("Still readable");
    const get = vi.spyOn(getDb().items, "get").mockRejectedValueOnce(new Error("Unavailable"));
    fireEvent.focus(window);
    await waitFor(() => expect(get).toHaveBeenCalled());
    await act(async () => {});
    expect(screen.getByText("Still readable")).toBeVisible();
    expect(screen.queryByText("Couldn't load this note.")).not.toBeInTheDocument();
  });

  test("ignores an answer for the note shown before", async () => {
    const other = await createNote({ content: "The other note" });
    const { note, rerender } = await openNote("The first note");
    const read = holdNextRead();
    fireEvent.focus(window);
    expect(read.started()).toBe(true);
    rerender(<NoteItemPage itemId={other.id} returnHref="/" />);
    expect(await screen.findByText("The other note")).toBeVisible();
    await act(async () => { read.release(); });
    expect(screen.getByText("The other note")).toBeVisible();
    expect(await storedContent(note.id)).toBe("The first note");
  });

  test("does not flash the not-found state when the note is moved to Trash here", async () => {
    const { note } = await openNote("Quiet card");
    fireEvent.click(screen.getByRole("button", { name: "Move note to Trash" }));
    fireEvent.click(screen.getByRole("button", { name: "Move to Trash" }));
    await waitFor(() => expect(mockNavigation.push).toHaveBeenCalledWith("/"));
    fireEvent.focus(window);
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(await getItem(note.id)).toBeNull();
    expect(screen.queryByText("Note not found.")).not.toBeInTheDocument();
  });
});

describe("the note editor", () => {
  async function openEditor(content: string, draft: string) {
    const opened = await openNote(content);
    fireEvent.click(screen.getByRole("button", { name: "Edit note" }));
    fireEvent.change(field(), { target: { value: draft } });
    return opened;
  }

  test("keeps its draft through a reload, and shows the newer text once closed", async () => {
    const { note } = await openEditor("Original", "My draft");
    const editor = field();
    await updateNote(note.id, { content: "Newer text" });
    fireEvent.focus(window);
    fireEvent(window, new Event(ITEMS_CHANGED_EVENT));
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(field()).toBe(editor);
    expect(editor).toHaveValue("My draft");
    fireEvent.click(screen.getByRole("button", { name: "Cancel edit" }));
    expect(await screen.findByText("Newer text")).toBeVisible();
  });

  test("stays open with its draft when the note is moved to Trash elsewhere", async () => {
    const { note } = await openEditor("Original", "My draft");
    await deleteItem(note.id);
    fireEvent.focus(window);
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(field()).toHaveValue("My draft");
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't save note.");
    expect(field()).toHaveValue("My draft");
    fireEvent.click(screen.getByRole("button", { name: "Cancel edit" }));
    expect(await screen.findByText("Note not found.")).toBeVisible();
  });

  test("a save over newer text writes nothing, keeps the draft, and can keep both versions", async () => {
    const { note } = await openEditor("Original", "My draft");
    await updateNote(note.id, { content: "Newer text" });

    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("This note changed somewhere else, so your changes aren't saved yet.");
    expect(field()).toHaveValue("My draft");
    expect(await storedContent(note.id)).toBe("Newer text");

    // Saving again without choosing still overwrites nothing.
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Save note" })).toBeEnabled());
    expect(await storedContent(note.id)).toBe("Newer text");
    expect(field()).toHaveValue("My draft");

    fireEvent.click(await screen.findByRole("button", { name: "Add newer text below" }));
    expect(field()).toHaveValue("My draft\n\n---\n\nNewer text");
    expect(field()).toHaveFocus();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(within(screen.getByRole("dialog")).getByText(/The newer text is below the line/)).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(await storedContent(note.id)).toBe("My draft\n\n---\n\nNewer text");
  });

  test("a second change elsewhere after adding the newer text is caught too", async () => {
    const { note } = await openEditor("Original", "My draft");
    await updateNote(note.id, { content: "Newer text" });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    fireEvent.click(await screen.findByRole("button", { name: "Add newer text below" }));
    await updateNote(note.id, { content: "Newest text" });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    expect(await screen.findByRole("button", { name: "Add newer text below" })).toBeVisible();
    expect(await storedContent(note.id)).toBe("Newest text");
    expect(field()).toHaveValue("My draft\n\n---\n\nNewer text");
  });

  test("names an image removed elsewhere, and saves once it is removed from the draft", async () => {
    const { note } = await openNote("Text");
    const withImages = await saveNoteWithImages(note.id, { content: "Text\n\n![Image](keepall-image:one)\n\n![Image](keepall-image:two)" }, [
      { id: "one", bytes: new Uint8Array([1]), mimeType: "image/png" }, { id: "two", bytes: new Uint8Array([2]), mimeType: "image/png" },
    ]);
    const [kept, removed] = noteImageAssetIds(withImages.content);
    fireEvent.focus(window);
    await waitFor(() => expect(screen.getAllByRole("img")).toHaveLength(2));
    fireEvent.click(screen.getByRole("button", { name: "Edit note" }));
    fireEvent.change(field(), { target: { value: `My draft\n\n![Image](keepall-image:${kept})\n\n![Image](keepall-image:${removed})` } });
    const newer = `Newer text\n\n![Image](keepall-image:${kept})`;
    await updateNote(note.id, { content: newer });
    expect(await getAsset(removed)).toBeUndefined();

    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    fireEvent.click(await screen.findByRole("button", { name: "Add newer text below" }));
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Image 2 in this note was removed somewhere else, so your changes aren't saved yet. Remove it from the list of images, then save.");
    expect(await storedContent(note.id)).toBe(newer);
    expect((field() as HTMLTextAreaElement).value).toContain(removed);

    // The message goes with the image, so it never points at the one that moves up to its number.
    fireEvent.click(screen.getByRole("button", { name: "Remove image 2" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(await storedContent(note.id)).toBe(`My draft\n\n![Image](keepall-image:${kept})\n\n---\n\n${newer}`);
    expect(await getAsset(kept)).toBeDefined();
  });

  test("shows the conflict over an earlier image error, and still reports a later one", async () => {
    const { note } = await openEditor("Original", "My draft");
    const chooseBadFile = () => fireEvent.change(screen.getByLabelText("Choose note images"), { target: { files: [new File(["x"], "notes.txt", { type: "text/plain" })] } });
    chooseBadFile();
    const imageError = (await screen.findByRole("alert")).textContent!;
    await updateNote(note.id, { content: "Newer text" });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    await screen.findByRole("button", { name: "Add newer text below" });
    expect(screen.getByRole("alert")).toHaveTextContent("This note changed somewhere else");
    chooseBadFile();
    expect(await screen.findByText(imageError)).toBeVisible();
    expect(screen.getByText(/This note changed somewhere else/)).toBeVisible();
  });

  test.each([
    ["plain", "markdown"], ["markdown", "plain"], ["markdown", "markdown"], ["plain", "plain"],
  ] as const)("a %s draft with newer %s text added is saved as Markdown when either is", async (mine, newer) => {
    const { note } = await openNote("Original", mine);
    fireEvent.click(screen.getByRole("button", { name: "Edit note" }));
    fireEvent.change(field(), { target: { value: "My draft" } });
    await updateNote(note.id, { content: "- [ ] Milk", format: newer });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    fireEvent.click(await screen.findByRole("button", { name: "Add newer text below" }));
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    const markdown = mine === "markdown" || newer === "markdown";
    expect(await getItem(note.id)).toMatchObject({ content: "My draft\n\n---\n\n- [ ] Milk" });
    expect((await getItem(note.id) as { format?: string }).format).toBe(markdown ? "markdown" : undefined);
    expect(screen.queryAllByRole("checkbox", { name: "Milk" })).toHaveLength(markdown ? 1 : 0);
  });

  test("keeps focus in the dialog when the newer text is added from Preview", async () => {
    const { note } = await openEditor("Original", "My draft");
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    await updateNote(note.id, { content: "Newer text" });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    const add = await screen.findByRole("button", { name: "Add newer text below" });
    add.focus();
    fireEvent.click(add);
    expect(screen.getByRole("button", { name: "Save note" })).toHaveFocus();
  });

  test("saves over a tag added elsewhere without a conflict and keeps the tag", async () => {
    const { note } = await openEditor("Original", "My draft");
    const tag = await createTag({ name: "later" });
    await assignTagToItem(note.id, tag.id);
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(await getItem(note.id)).toMatchObject({ content: "My draft", tagIds: [tag.id] });
  });
});
