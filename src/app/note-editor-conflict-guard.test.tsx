import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useEffect } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import { createNote, getItem, updateNote } from "@/persistence/items";
import { ItemNavigationHistory } from "./item-route-viewer";
import { NoteItemPage } from "./note-item-page";

// The unsaved-changes question and the check for newer text, together, on the real (fake-indexeddb) store.
// updateNote stands in for another tab or an agent.

/** Stands in for Next's router, which follows the address on every popstate it hears. */
const routed = vi.fn();
function Router() {
  useEffect(() => {
    const hear = () => routed(window.location.pathname);
    window.addEventListener("popstate", hear);
    return () => window.removeEventListener("popstate", hear);
  }, []);
  return null;
}

beforeEach(() => {
  routed.mockReset();
  window.history.replaceState(null, "", "/library");
  window.history.pushState(null, "", "/items/one");
});

const field = () => screen.getByRole("textbox", { name: "Note content" });
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)));
const question = () => screen.findByRole("dialog", { name: "Discard unsaved changes?" });
const reloadAsks = () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));

async function storedContent(id: string) {
  const item = await getItem(id);
  return item?.type === "note" ? item.content : null;
}

/** Opens the editor on "Original", types `draft` if there is one, then changes the stored note elsewhere. */
async function editWhileItChanges(draft?: string) {
  const note = await createNote({ content: "Original", format: "plain" });
  render(<><ItemNavigationHistory /><Router /><NoteItemPage itemId={note.id} returnHref="/" /></>);
  fireEvent.click(await screen.findByRole("button", { name: "Edit note" }));
  if (draft) fireEvent.change(field(), { target: { value: draft } });
  await updateNote(note.id, { content: "Newer text" });
  return note;
}

async function saveIsRefused() {
  fireEvent.click(screen.getByRole("button", { name: "Save note" }));
  expect(await screen.findByRole("button", { name: "Add newer text below" })).toBeEnabled();
}

async function goBack() {
  act(() => window.history.back());
  await settle();
}

async function answer(button: "Keep editing" | "Discard changes") {
  fireEvent.click(within(await question()).getByRole("button", { name: button }));
  await settle();
}

test("after a refused save, Back asks, and staying keeps the draft and the message", async () => {
  const note = await editWhileItChanges("My draft");
  await saveIsRefused();
  await goBack();
  await answer("Keep editing");
  expect(routed).not.toHaveBeenCalled();
  expect(window.location.pathname).toBe("/items/one");
  expect(field()).toHaveValue("My draft");
  expect(screen.getByRole("alert")).toHaveTextContent("This note changed somewhere else, so your changes aren't saved yet.");
  expect(screen.getByRole("button", { name: "Add newer text below" })).toBeEnabled();
  expect(await storedContent(note.id)).toBe("Newer text");
});

test("after a refused save, Back then discard leaves and the newer stored text stays", async () => {
  const note = await editWhileItChanges("My draft");
  await saveIsRefused();
  await goBack();
  await answer("Discard changes");
  await waitFor(() => expect(window.location.pathname).toBe("/library"));
  expect(routed.mock.calls).toEqual([["/library"]]);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(await storedContent(note.id)).toBe("Newer text");
  expect(reloadAsks()).toBe(false);
});

test("a draft with the newer text added is still unsaved, so Back and a reload ask until it is saved", async () => {
  const note = await editWhileItChanges("My draft");
  await saveIsRefused();
  fireEvent.click(screen.getByRole("button", { name: "Add newer text below" }));
  const both = "My draft\n\n---\n\nNewer text";
  expect(field()).toHaveValue(both);
  expect(reloadAsks()).toBe(true);
  await goBack();
  await answer("Keep editing");
  expect(field()).toHaveValue(both);
  expect(await storedContent(note.id)).toBe("Newer text");
  fireEvent.click(screen.getByRole("button", { name: "Save note" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(await storedContent(note.id)).toBe(both);
  expect(reloadAsks()).toBe(false);
  await goBack();
  expect(routed).toHaveBeenLastCalledWith(window.location.pathname);
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("an unchanged editor doesn't ask when its note changes elsewhere", async () => {
  await editWhileItChanges();
  fireEvent.focus(window);
  await settle();
  expect(reloadAsks()).toBe(false);
  await goBack();
  expect(screen.queryByRole("dialog", { name: "Discard unsaved changes?" })).toBeNull();
  expect(routed.mock.calls).toEqual([["/library"]]);
});
