import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import type { Item } from "@/domain/item";
import { buildVideo } from "@/domain/video";
import { getDb } from "@/persistence/db";
import { createDocument, updateDocument } from "@/persistence/documents";
import { createImage, createLink, getItem, updateImage, updateLink } from "@/persistence/items";
import { updateVideoDetails } from "@/persistence/videos";
import { Library } from "./library";

// The library's own editors on the real (fake-indexeddb) store. A direct persistence call stands in for another tab.

// jsdom has no layout, so the grid is a plain list.
vi.mock("./library-masonry", () => ({
  LibraryMasonry: ({ items, renderItem }: { items: Item[]; renderItem: (item: Item) => ReactNode }) => (
    <ul>{items.map((item) => renderItem(item))}</ul>
  ),
}));

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

const URL = "https://example.com/article";
const cases = {
  link: {
    create: async () => (await createLink({ url: URL, title: "Title", noteContent: "Original" })).id,
    save: (id: string, notes: string) => updateLink(id, { url: URL, title: "Title", noteContent: notes }),
    label: "My note (optional)",
  },
  image: {
    create: async () => (await createImage({ assets: [{ bytes: new Uint8Array([1]), mimeType: "image/png" }], title: "Title", caption: "Original" })).id,
    save: (id: string, notes: string) => updateImage(id, { title: "Title", caption: notes }),
    label: "Notes",
  },
  video: {
    create: async () => {
      const video = buildVideo({ assetId: "clip", fileName: "clip.mp4", title: "Title", noteContent: "Original" });
      await getDb().items.add(video);
      return video.id;
    },
    save: (id: string, notes: string) => updateVideoDetails(id, { title: "Title", noteContent: notes, noteFormat: "plain" }),
    label: "Notes",
  },
  document: {
    create: async () => (await createDocument({ fileName: "file.md", bytes: new TextEncoder().encode("Body"), title: "Title", noteContent: "Original" })).id,
    save: (id: string, notes: string) => updateDocument(id, { title: "Title", noteContent: notes }),
    label: "My note (optional)",
  },
} as const;

async function storedNotes(id: string) {
  const item = await getItem(id);
  return item?.type === "image" ? item.caption : item && item.type !== "note" ? item.noteContent : null;
}

test.each(Object.keys(cases) as (keyof typeof cases)[])("saving a %s that changed elsewhere keeps the newer notes and the draft", async (kind) => {
  const { create, save, label } = cases[kind];
  const id = await create();
  render(<Library />);
  fireEvent.click(await screen.findByRole("button", { name: /^Actions for / }));
  fireEvent.click(await screen.findByRole("menuitem", { name: "Edit" }));
  const notes = await screen.findByLabelText(label);
  fireEvent.change(notes, { target: { value: "Mine" } });
  await save(id, "Theirs");
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

  fireEvent.click(await screen.findByRole("button", { name: "Add newer text below" }));
  expect(await storedNotes(id)).toBe("Theirs");
  expect(notes).toHaveValue("Mine\n\n---\n\nTheirs");
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(await storedNotes(id)).toBe("Mine\n\n---\n\nTheirs");
});
