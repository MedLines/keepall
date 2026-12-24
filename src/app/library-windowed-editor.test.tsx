import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createCollection } from "@/persistence/collections";
import { getDb } from "@/persistence/db";
import { createNote } from "@/persistence/items";
import { mockNavigation } from "../../vitest.setup";
import { ITEMS_CHANGED_EVENT } from "./items-events";
import { Library } from "./library";

// The library's editor lives in its card, and from 60 items up only the cards near the screen are mounted. These tests
// keep the real grid and give jsdom just enough layout for it: every card is 200px high in an 800px window.

const CARD_HEIGHT = 200;
const ITEM_COUNT = 80;

beforeEach(async () => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
    return this.hasAttribute("data-item-id") ? CARD_HEIGHT : 800;
  });
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(1000);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1000);
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(CARD_HEIGHT * ITEM_COUNT);

  // One old note without a collection, under many newer notes that have one.
  const collection = await createCollection({ name: "Reading" });
  const db = getDb();
  await db.items.bulkPut(Array.from({ length: ITEM_COUNT }, (_, index) => ({
    type: "note" as const, id: `note-${index}`, title: `Note ${index}`, content: "Saved text", format: "plain" as const,
    createdAt: index + 1, updatedAt: index + 1, collectionIds: index === 0 ? [] : [collection.id], tagIds: [],
  })));
});

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const card = (title: string) => document.querySelector(`li[data-item-id][aria-label="${title}"]`);
const editor = () => screen.queryByRole("textbox", { name: "Note content" });

async function startEdit(title: string) {
  fireEvent.click(within(await screen.findByRole("listitem", { name: title })).getByRole("button", { name: `Actions for ${title}` }));
  fireEvent.click(await screen.findByRole("menuitem", { name: "Edit" }));
  expect(editor()).toBeInTheDocument();
}

/** The browser's Back: the address has already changed when the page hears about it. */
async function goBackTo(href: string) {
  window.history.replaceState(null, "", href);
  await act(async () => { fireEvent.popState(window); });
}

function scrollTo(top: number) {
  const viewport = document.querySelector("[data-masonry-scope]")!.closest('[data-slot="scroll-area-viewport"]')!;
  act(() => {
    viewport.scrollTop = top;
    fireEvent.scroll(viewport);
  });
}

async function saveNew(title: string) {
  await createNote({ title, content: "New text" });
  window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
}

/** Lets a reload that is due happen. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 400)));

test("the test library mounts only the cards near the screen", async () => {
  render(<Library />);
  await waitFor(() => expect(card("Note 79")).toBeInTheDocument());
  expect(card("Note 0")).toBeNull();
});

test("Back to a view where the edited card is off screen closes the editor and shows later changes", async () => {
  mockNavigation.push("/?unsorted=1");
  render(<Library />);
  await startEdit("Note 0");
  await goBackTo("/");
  expect(editor()).toBeNull();
  expect(card("Note 0")).toBeNull();

  await saveNew("Saved after Back");
  await waitFor(() => expect(card("Saved after Back")).toBeInTheDocument());
});

test("an edited card that leaves the window releases the held reload, and its editor stays closed on return", async () => {
  render(<Library />);
  await startEdit("Note 79");
  await saveNew("Saved during the edit");
  await settle();
  expect(editor()).toBeInTheDocument();
  expect(card("Saved during the edit")).toBeNull();

  scrollTo(CARD_HEIGHT * 15);
  expect(editor()).toBeNull();
  await settle();
  scrollTo(0);
  await waitFor(() => expect(card("Saved during the edit")).toBeInTheDocument());
  expect(card("Note 79")).toBeInTheDocument();
  expect(editor()).toBeNull();
});

test("the editor keeps its draft and holds reloads under StrictMode's double mount", async () => {
  render(<StrictMode><Library /></StrictMode>);
  await startEdit("Note 79");
  fireEvent.change(editor()!, { target: { value: "My draft" } });
  await saveNew("Saved during the edit");
  await settle();
  expect(editor()).toHaveValue("My draft");
  expect(card("Saved during the edit")).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Cancel edit" }));
  await waitFor(() => expect(card("Saved during the edit")).toBeInTheDocument());
});

test("a card remounted within one update keeps its editor open", async () => {
  mockNavigation.push("/?layout=list");
  render(<Library />);
  await startEdit("Note 79");
  const before = card("Note 79");
  await goBackTo("/");
  await settle();
  expect(card("Note 79")).not.toBe(before);
  expect(editor()).toBeInTheDocument();

  await saveNew("Saved during the edit");
  await settle();
  expect(card("Saved during the edit")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Cancel edit" }));
  await waitFor(() => expect(card("Saved during the edit")).toBeInTheDocument());
});
