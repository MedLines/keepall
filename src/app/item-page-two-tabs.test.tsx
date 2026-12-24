import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { buildVideo } from "@/domain/video";
import { isolate } from "@/i18n/bidi";
import { getDb } from "@/persistence/db";
import { createDocument, getDocumentOriginal, updateDocument } from "@/persistence/documents";
import { createImage, createLink, createNote, deleteItem, getItem, updateImage, updateLink } from "@/persistence/items";
import { updateVideoDetails } from "@/persistence/videos";
import { ITEMS_CHANGED_EVENT } from "./items-events";
import { ItemPageContent } from "./item-page-content";

// The item pages on the real (fake-indexeddb) store. A direct persistence call stands in for another tab or an agent.

vi.mock("./library-item-media", () => ({ LibraryItemMedia: () => <div /> }));

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

const URL = "https://example.com/article";
const bytesOf = (text: string) => new TextEncoder().encode(text);
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)));

type Details = { title: string; notes: string };
const KINDS = {
  link: {
    async create() { return (await createLink({ url: URL, title: "Title", noteContent: "Original" })).id; },
    save: (id: string, { title, notes }: Details) => updateLink(id, { url: URL, title, noteContent: notes, noteFormat: "plain" }),
    notesLabel: "My note (optional)", titleLabel: "Title",
  },
  image: {
    async create() { return (await createImage({ assets: [{ bytes: new Uint8Array([1]), mimeType: "image/png" }], title: "Title", caption: "Original" })).id; },
    save: (id: string, { title, notes }: Details) => updateImage(id, { title, caption: notes, captionFormat: "plain", sourceUrl: "" }),
    notesLabel: "Notes", titleLabel: "Title (optional)",
  },
  video: {
    async create() {
      const video = buildVideo({ assetId: crypto.randomUUID(), fileName: "clip.mp4", title: "Title", noteContent: "Original" });
      await getDb().items.add(video);
      return video.id;
    },
    save: (id: string, { title, notes }: Details) => updateVideoDetails(id, { title, noteContent: notes, noteFormat: "plain" }),
    notesLabel: "Notes", titleLabel: "Title",
  },
  document: {
    async create() { return (await createDocument({ fileName: "file.md", bytes: bytesOf("Body"), title: "Title", noteContent: "Original" })).id; },
    save: (id: string, { title, notes }: Details) => updateDocument(id, { title, noteContent: notes, noteFormat: "plain" }),
    notesLabel: "My note (optional)", titleLabel: "Title",
  },
} as const;
type Kind = keyof typeof KINDS;
const kinds = Object.keys(KINDS) as Kind[];

async function stored(id: string): Promise<Details> {
  const item = await getItem(id);
  if (!item || item.type === "note") throw new Error("unexpected item");
  return { title: item.title, notes: (item.type === "image" ? item.caption : item.noteContent) ?? "" };
}

const editButton = () => screen.findByRole("button", { name: /^Edit (details|note|document)/ });

async function openEditor(id: string) {
  render(<ItemPageContent itemId={id} returnHref="/" />);
  const button = await editButton();
  button.focus();
  fireEvent.click(button);
  return screen.findByRole("dialog");
}
const field = (kind: Kind, name: "notes" | "title") =>
  // A label holds its field's hint too, so the text only starts with the name.
  screen.findByLabelText((text) => text.startsWith(name === "notes" ? KINDS[kind].notesLabel : KINDS[kind].titleLabel), { selector: "input, textarea" });
const type = async (kind: Kind, name: "notes" | "title", value: string) => fireEvent.change(await field(kind, name), { target: { value } });
const save = () => fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
const closed = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

describe.each(kinds)("a %s edited in two tabs", (kind) => {
  test("keeps the newer notes and the draft, then saves both", async () => {
    const id = await KINDS[kind].create();
    await openEditor(id);
    await type(kind, "notes", "Mine");
    await KINDS[kind].save(id, { title: "Title", notes: "Theirs" });
    save();

    const add = await screen.findByRole("button", { name: "Add newer text below" });
    expect(screen.getByRole("alert")).toHaveTextContent("This item changed somewhere else, so your changes aren't saved yet.");
    expect(await field(kind, "notes")).toHaveValue("Mine");
    expect(await stored(id)).toEqual({ title: "Title", notes: "Theirs" });

    save();
    expect(await screen.findByRole("button", { name: "Add newer text below" })).toBeEnabled();
    expect((await stored(id)).notes).toBe("Theirs");

    fireEvent.click(add.isConnected ? add : screen.getByRole("button", { name: "Add newer text below" }));
    expect(await field(kind, "notes")).toHaveValue("Mine\n\n---\n\nTheirs");
    expect(await field(kind, "notes")).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("The newer text is below the line.");
    save();
    await closed();
    expect(await stored(id)).toEqual({ title: "Title", notes: "Mine\n\n---\n\nTheirs" });
  });

  test("still shows the newer title when Save is pressed again before the newer notes are added", async () => {
    const id = await KINDS[kind].create();
    await openEditor(id);
    await type(kind, "title", "My title");
    await type(kind, "notes", "Mine");
    await KINDS[kind].save(id, { title: "Their title", notes: "Theirs" });
    save();
    await screen.findByRole("button", { name: "Add newer text below" });
    save();
    await settle();
    fireEvent.click(await screen.findByRole("button", { name: "Add newer text below" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Check the newer version under each field");
    expect(await field(kind, "title")).toHaveAccessibleDescription(`Newer version: ${isolate("Their title")}`);
    save();
    await closed();
    expect(await stored(id)).toEqual({ title: "My title", notes: "Mine\n\n---\n\nTheirs" });
  });

  test("shows a newer title before a save may replace it", async () => {
    const id = await KINDS[kind].create();
    await openEditor(id);
    await type(kind, "title", "Mine");
    await KINDS[kind].save(id, { title: "Theirs", notes: "Original" });
    save();

    await waitFor(async () => expect(await field(kind, "title")).toHaveAccessibleDescription(`Newer version: ${isolate("Theirs")}`));
    expect(screen.queryByRole("button", { name: "Add newer text below" })).toBeNull();
    expect(await stored(id)).toEqual({ title: "Theirs", notes: "Original" });
    save();
    await closed();
    expect(await stored(id)).toEqual({ title: "Mine", notes: "Original" });
  });

  test("keeps both edits when each tab changed another field", async () => {
    const id = await KINDS[kind].create();
    await openEditor(id);
    await type(kind, "notes", "Mine");
    await KINDS[kind].save(id, { title: "Theirs", notes: "Original" });
    save();
    await closed();
    expect(await stored(id)).toEqual({ title: "Theirs", notes: "Mine" });
  });

  test("stays open with its text when the item is trashed elsewhere, and the page follows once it closes", async () => {
    const id = await KINDS[kind].create();
    await openEditor(id);
    await type(kind, "notes", "Mine");
    await deleteItem(id);
    fireEvent(window, new Event(ITEMS_CHANGED_EVENT));
    await settle();
    expect(await field(kind, "notes")).toHaveValue("Mine");

    save();
    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn.t save|no longer available/i);
    expect(await field(kind, "notes")).toHaveValue("Mine");

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    const discard = screen.queryByRole("button", { name: "Discard changes" });
    if (discard) fireEvent.click(discard);
    expect(await screen.findByText(/not found/i)).toBeVisible();
  });

  test("gives focus back to the edit button when its editor closes", async () => {
    const id = await KINDS[kind].create();
    await openEditor(id);
    await field(kind, "notes");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await closed();
    await waitFor(async () => expect(await editButton()).toHaveFocus());
  });
});

test("a text document's own text gets the same check as its notes", async () => {
  const id = await KINDS.document.create();
  await openEditor(id);
  const content = await screen.findByRole("textbox", { name: "Markdown content" });
  fireEvent.change(content, { target: { value: "My body" } });
  await updateDocument(id, { title: "Title", noteContent: "Original", content: "Their body" });
  save();
  fireEvent.click(await screen.findByRole("button", { name: "Add newer text below" }));
  expect(content).toHaveValue("My body\n\n---\n\nTheir body");
  save();
  await closed();
  expect(new TextDecoder().decode((await getDocumentOriginal(id))!.bytes)).toBe("My body\n\n---\n\nTheir body");
});

test("an open page edits the file text another tab saved", async () => {
  const id = (await createDocument({ fileName: "file.md", bytes: bytesOf("Body"), title: "Title", noteContent: "" })).id;
  render(<ItemPageContent itemId={id} returnHref="/" />);
  await editButton();
  await updateDocument(id, { title: "Title", noteContent: "", noteFormat: "plain", content: "Theirs" });
  fireEvent(window, new Event("focus"));
  await settle();
  fireEvent.click(await editButton());
  await screen.findByRole("dialog");
  await waitFor(() => expect(screen.getByDisplayValue("Theirs")).toBeVisible());
});

test("a link saved as a note elsewhere keeps the open link editor until it closes", async () => {
  const id = await KINDS.link.create();
  await openEditor(id);
  await type("link", "notes", "Mine");
  await updateLink(id, { url: "", title: "Title", noteContent: "Theirs" });
  fireEvent(window, new Event(ITEMS_CHANGED_EVENT));
  await settle();
  expect(await field("link", "notes")).toHaveValue("Mine");

  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(await screen.findByRole("button", { name: "Edit note" })).toBeVisible();
  expect(screen.getByText("Theirs")).toBeVisible();
});

test("a note that became a link elsewhere keeps the open note editor until it closes", async () => {
  const note = await createNote({ content: "Original" });
  await openEditor(note.id);
  const content = await screen.findByRole("textbox", { name: "Note content" });
  fireEvent.change(content, { target: { value: "Mine" } });
  const link = await createLink({ url: URL, title: "Now a link" });
  await getDb().items.put({ ...link, id: note.id, updatedAt: Date.now() + 1 });
  fireEvent(window, new Event(ITEMS_CHANGED_EVENT));
  await settle();
  expect(content).toBeInTheDocument();
  expect(content).toHaveValue("Mine");

  fireEvent.click(screen.getByRole("button", { name: "Cancel edit" }));
  expect(await screen.findByRole("heading", { name: "Now a link" })).toBeVisible();
});

test("closing a note's editor gives focus back to the button that opened it", async () => {
  const note = await createNote({ content: "Original" });
  await openEditor(note.id);
  fireEvent.click(screen.getByRole("button", { name: "Cancel edit" }));
  await closed();
  await waitFor(() => expect(screen.getByRole("button", { name: "Edit note" })).toHaveFocus());

  fireEvent.click(screen.getByRole("button", { name: "Edit note" }));
  fireEvent.change(await screen.findByRole("textbox", { name: "Note content" }), { target: { value: "Changed" } });
  fireEvent.click(screen.getByRole("button", { name: "Save note" }));
  await closed();
  await waitFor(() => expect(screen.getByRole("button", { name: "Edit note" })).toHaveFocus());

  const addImage = screen.getByRole("button", { name: "Add image" });
  addImage.focus();
  fireEvent.click(addImage);
  fireEvent.click(await screen.findByRole("button", { name: "Cancel edit" }));
  await closed();
  await waitFor(() => expect(screen.getByRole("button", { name: "Add image" })).toHaveFocus());
  expect(await getItem(note.id)).toMatchObject({ content: "Changed" });
});
