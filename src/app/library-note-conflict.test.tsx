import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import type { Item } from "@/domain/item";
import { getDb } from "@/persistence/db";
import { createNote, deleteItem, getItem, updateNote } from "@/persistence/items";
import { mockNavigation } from "../../vitest.setup";
import { Library } from "./library";

// The library's own note editor on the real (fake-indexeddb) store. updateNote stands in for another tab or an agent.

// jsdom has no layout, so the grid is a plain list.
vi.mock("./library-masonry", () => ({
  LibraryMasonry: ({ items, renderItem }: { items: Item[]; renderItem: (item: Item) => ReactNode }) => (
    <ul>{items.map((item) => renderItem(item))}</ul>
  ),
}));

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

const field = () => screen.getByRole("textbox", { name: "Note content" });
const save = () => fireEvent.click(screen.getByRole("button", { name: "Save note" }));

async function storedContent(id: string) {
  const item = await getItem(id);
  return item?.type === "note" ? item.content : null;
}

/** Comes back to the tab and waits for the reload that follows. */
async function returnToTab() {
  fireEvent.focus(window);
  await act(() => new Promise((resolve) => setTimeout(resolve, 300)));
}

/** Opens the library's editor on a new note and types `draft`. */
async function editInLibrary(content: string, draft: string) {
  const note = await createNote({ content, format: "plain" });
  render(<Library />);
  fireEvent.click(await screen.findByRole("button", { name: /^Actions for / }));
  fireEvent.click(await screen.findByRole("menuitem", { name: "Edit" }));
  fireEvent.change(field(), { target: { value: draft } });
  return note;
}

test("saving a note that changed elsewhere keeps the newer text and the draft", async () => {
  const note = await editInLibrary("Original", "My draft");
  await updateNote(note.id, { content: "Newer text" });
  save();

  expect(await screen.findByRole("button", { name: "Add newer text below" })).toBeEnabled();
  expect(screen.getByRole("alert")).toHaveTextContent("This note changed somewhere else, so your changes aren't saved yet.");
  expect(field()).toHaveValue("My draft");
  expect(await storedContent(note.id)).toBe("Newer text");

  fireEvent.click(screen.getByRole("button", { name: "Add newer text below" }));
  save();
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(await storedContent(note.id)).toBe("My draft\n\n---\n\nNewer text");
});

test("the check still holds after the library reloads under the open editor", async () => {
  const note = await editInLibrary("Original", "My draft");
  await updateNote(note.id, { content: "Newer text" });
  await returnToTab();
  save();

  expect(await screen.findByRole("button", { name: "Add newer text below" })).toBeEnabled();
  expect(field()).toHaveValue("My draft");
  expect(await storedContent(note.id)).toBe("Newer text");
});

test("a conflict from one edit is gone when the editor opens again", async () => {
  const note = await editInLibrary("Original", "My draft");
  await updateNote(note.id, { content: "Newer text" });
  save();
  await screen.findByRole("button", { name: "Add newer text below" });
  fireEvent.click(screen.getByRole("button", { name: "Cancel edit" }));
  await returnToTab();

  fireEvent.click(await screen.findByRole("button", { name: /^Actions for / }));
  fireEvent.click(await screen.findByRole("menuitem", { name: "Edit" }));
  expect(field()).toHaveValue("Newer text");
  expect(screen.queryByRole("button", { name: "Add newer text below" })).toBeNull();
  fireEvent.change(field(), { target: { value: "Second try" } });
  save();
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(await storedContent(note.id)).toBe("Second try");
});

test("a note whose image left the library names the image and keeps the draft", async () => {
  const draft = "Look\n![](keepall-image:gone)";
  const note = await editInLibrary("Original", draft);
  save();

  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/image 1/i));
  expect(field()).toHaveValue(draft);
  expect(await storedContent(note.id)).toBe("Original");
});

test("coming back to a search the changed note no longer matches keeps the open editor", async () => {
  mockNavigation.push("/?q=Original");
  const note = await editInLibrary("Original", "My draft");
  await updateNote(note.id, { content: "Newer text" });
  await returnToTab();

  expect(field()).toHaveValue("My draft");
  save();
  expect(await screen.findByRole("button", { name: "Add newer text below" })).toBeEnabled();
  expect(await storedContent(note.id)).toBe("Newer text");

  // The reload held back while the editor was open follows once it closes.
  expect(screen.getByRole("listitem", { name: "Original", hidden: true })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Cancel edit" }));
  await waitFor(() => expect(screen.queryByRole("listitem", { name: "Original" })).toBeNull());
});

test("a note moved to Trash elsewhere keeps the open editor and its draft", async () => {
  const note = await editInLibrary("Original", "My draft");
  await deleteItem(note.id);
  await returnToTab();

  expect(field()).toHaveValue("My draft");
  save();
  expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't save note.");
  expect(field()).toHaveValue("My draft");
  expect((await getDb().items.get(note.id))?.deletedAt).toBeDefined();
});
