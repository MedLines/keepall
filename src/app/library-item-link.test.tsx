import { act, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { createImage, createNote, deleteItem } from "@/persistence/items";
import * as persistence from "@/persistence/items";
import { mockNavigation } from "../../vitest.setup";
import { readItemNavigation } from "./item-navigation-snapshot";
import { Library } from "./library";

// Addresses saved before items had their own pages: /?item=<id>&slide=<n>.

vi.mock("@/persistence/items", { spy: true });

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

/** The page change itself is Next's; holding it shows what is on screen until then. */
const holdNavigation = () => mockNavigation.replace.mockImplementation(() => {});
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 250)));

async function openAddress(href: string) {
  mockNavigation.push(href);
  mockNavigation.push.mockClear();
  holdNavigation();
  render(<Library />);
  expect(screen.getByRole("status", { name: "Loading item" })).toBeInTheDocument();
  await waitFor(() => expect(mockNavigation.replace).toHaveBeenCalled());
  await settle();
  // One replaced entry: nothing is added to the history and nothing loops.
  expect(mockNavigation.replace).toHaveBeenCalledTimes(1);
  expect(mockNavigation.push).not.toHaveBeenCalled();
  expect(document.querySelector('input[type="search"]')).toBeNull();
}

test("an old item address opens the item's page and shows no library first", async () => {
  const note = await createNote({ content: "Text" });
  await openAddress(`/?item=${note.id}`);
  expect(mockNavigation.replace).toHaveBeenCalledWith(`/items/${note.id}?from=%2F`, { scroll: false });
});

test("filters in the same address become the way back", async () => {
  await openAddress("/?q=garden&collection=c1&type=note&layout=list&item=n1");
  const target = new URL(mockNavigation.replace.mock.calls[0][0], "https://keepall.example");
  expect(target.pathname).toBe("/items/n1");
  expect(target.searchParams.get("from")).toBe("/?q=garden&collection=c1&type=note&layout=list");
});

test("a slide opens the image at that picture", async () => {
  const image = await createImage({ assets: [1, 2, 3].map((value) => ({ bytes: new Uint8Array([value]), mimeType: "image/png" })) });
  await openAddress(`/?item=${image.id}&slide=2`);
  expect(readItemNavigation(image.id)?.previewImageAssetId).toBe(image.assetIds[2]);
});

test("a slide past the last picture opens the last one", async () => {
  const image = await createImage({ assets: [1, 2].map((value) => ({ bytes: new Uint8Array([value]), mimeType: "image/png" })) });
  await openAddress(`/?item=${image.id}&slide=9`);
  expect(readItemNavigation(image.id)?.previewImageAssetId).toBe(image.assetIds[1]);
});

test("missing and trashed items go to their page too, which says so", async () => {
  await openAddress("/?item=missing&slide=1");
  expect(mockNavigation.replace).toHaveBeenCalledWith("/items/missing?from=%2F", { scroll: false });
});

test("a trashed item goes to its page", async () => {
  const note = await createNote({ content: "Text" });
  await deleteItem(note.id);
  await openAddress(`/?item=${note.id}&slide=1`);
  expect(mockNavigation.replace).toHaveBeenCalledWith(`/items/${note.id}?from=%2F`, { scroll: false });
});

test("the item still opens when storage can't be read for the slide", async () => {
  vi.mocked(persistence.getItem).mockRejectedValueOnce(new Error("Storage is busy"));
  await openAddress("/?item=n1&slide=1");
  expect(mockNavigation.replace).toHaveBeenCalledWith("/items/n1?from=%2F", { scroll: false });
});

test.each([["a/../b", "a%2F..%2Fb"], ["100%", "100%25"], ["?x#y", "%3Fx%23y"]])("the ID %s stays one part of the address", async (id, part) => {
  await openAddress(`/?item=${encodeURIComponent(id)}`);
  expect(mockNavigation.replace).toHaveBeenCalledWith(`/items/${part}?from=%2F`, { scroll: false });
});

test.each([".", ".."])("the ID %s, which no address can hold, leaves the library open without it", async (id) => {
  mockNavigation.push(`/?q=garden&item=${id}`);
  render(<Library />);
  expect(await screen.findByRole("main", { name: "All items" })).toBeInTheDocument();
  await settle();
  expect(mockNavigation.replace.mock.calls).toEqual([["/?q=garden", { scroll: false }]]);
});

test("an empty item in the address is ignored", async () => {
  mockNavigation.push("/?item=&slide=2");
  render(<Library />);
  expect(await screen.findByRole("main", { name: "All items" })).toBeInTheDocument();
  await settle();
  expect(mockNavigation.replace).not.toHaveBeenCalled();
});

test("coming back to an old address from the library redirects once", async () => {
  render(<Library />);
  await screen.findByRole("main", { name: "All items" });
  await settle();
  mockNavigation.replace.mockClear();
  act(() => { mockNavigation.push("/?item=n1"); });
  await waitFor(() => expect(mockNavigation.replace).toHaveBeenCalledWith("/items/n1?from=%2F", { scroll: false }));
  await settle();
  expect(mockNavigation.replace).toHaveBeenCalledTimes(1);
});
