import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import type { ImageItem } from "@/domain/image";
import type { NoteItem } from "@/domain/note";
import type { VideoItem } from "@/domain/video";
import { createImage, listItems } from "@/persistence/items";
import { BookmarksImport } from "./bookmarks-import";
import { CaptureHost } from "./capture-host";
import { prepareLocalVideo } from "./prepare-local-video";
import { readClipboardImageAndText } from "./read-clipboard-capture";

// Everything saves to the test's own IndexedDB; only what jsdom can't do is replaced.
vi.mock("./read-clipboard-capture", () => ({ readClipboardImageAndText: vi.fn() }));
vi.mock("./prepare-local-video", () => ({ prepareLocalVideo: vi.fn() }));

const URL_TEXT = "https://example.com/article";
const video = () => new File(["video"], "clip.mp4", { type: "video/mp4" });
const image = (name: string, byte: number) => new File([new Uint8Array([byte, 80, 78, 71])], name, { type: "image/png" });

beforeEach(() => {
  vi.mocked(readClipboardImageAndText).mockReset().mockResolvedValue({ image: null, text: "" });
  vi.mocked(prepareLocalVideo).mockReset().mockResolvedValue(null as never);
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
});

async function openDrawer() {
  render(<CaptureHost />);
  fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
  const input = await screen.findByLabelText("Link, note, or image");
  await waitFor(() => expect(input).toBeEnabled());
  return input;
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function attach(...files: File[]) {
  fireEvent.change(screen.getByLabelText("Choose files"), { target: { files } });
}

async function openLinkWithNote() {
  await openDrawer();
  type("Link, note, or image", URL_TEXT);
  type("Your note (optional)", "Why I kept this");
}

async function save() {
  await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toBeEnabled());
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
}

async function saveOne<T>() {
  await save();
  await screen.findByText("Saved to your library.");
  const items = await listItems();
  expect(items).toHaveLength(1);
  return items[0] as T;
}

test("a paragraph typed before a video is attached is saved as the video's note", async () => {
  await openDrawer();
  type("Link, note, or image", "A paragraph I typed.\n\nAnd a second one.");
  attach(video());
  expect(await screen.findByLabelText("Notes (optional)")).toHaveValue("A paragraph I typed.\n\nAnd a second one.");
  expect(screen.getByLabelText("Video title")).toHaveValue("");
  expect((await saveOne<VideoItem>()).noteContent).toBe("A paragraph I typed.\n\nAnd a second one.");
});

test("a link and its note both move into the video's note, and removing the video puts each back in its field", async () => {
  await openLinkWithNote();
  attach(video());
  expect(await screen.findByLabelText("Notes (optional)")).toHaveValue(`${URL_TEXT}\n\nWhy I kept this`);
  fireEvent.click(screen.getByRole("button", { name: "Remove video" }));
  expect(screen.getByLabelText("Link, note, or image")).toHaveValue(URL_TEXT);
  expect(screen.getByLabelText("Your note (optional)")).toHaveValue("Why I kept this");
});

test("removing a video keeps a title and note edited while it was attached", async () => {
  await openDrawer();
  type("Link, note, or image", "First thought");
  attach(video());
  await screen.findByLabelText("Notes (optional)");
  type("Video title", "My title");
  type("Notes (optional)", "First thought, longer");
  fireEvent.click(screen.getByRole("button", { name: "Remove video" }));
  expect(screen.getByLabelText("Link, note, or image")).toHaveValue("My title\n\nFirst thought, longer");
});

test("clipboard text nobody typed does not become a video's note", async () => {
  vi.mocked(readClipboardImageAndText).mockResolvedValue({ image: null, text: "Old clipboard text" });
  await openDrawer();
  await waitFor(() => expect(screen.getByLabelText("Link, note, or image")).toHaveValue("Old clipboard text"));
  attach(video());
  expect(await screen.findByLabelText("Notes (optional)")).toHaveValue("");
  fireEvent.click(screen.getByRole("button", { name: "Remove video" }));
  expect(screen.getByLabelText("Link, note, or image")).toHaveValue("");
});

test("an image attached to a link shows the typed note and saves it with the source", async () => {
  await openLinkWithNote();
  attach(image("one.png", 1));
  await screen.findByLabelText("1 image attached");
  expect(screen.getByLabelText("Optional source URL or caption")).toHaveValue(URL_TEXT);
  expect(screen.getByLabelText("Your note (optional)")).toHaveValue("Why I kept this");
  type("Your note (optional)", "");
  type("Your note (optional)", "Why I really kept this");
  const saved = await saveOne<ImageItem>();
  expect(saved).toMatchObject({ type: "image", caption: "Why I really kept this", sourceUrl: URL_TEXT });
});

test("a caption typed over the link joins the note", async () => {
  await openLinkWithNote();
  attach(image("one.png", 1));
  await screen.findByLabelText("1 image attached");
  type("Optional source URL or caption", "A caption");
  expect(screen.getAllByRole("button", { name: "Markdown" })).toHaveLength(1);
  expect((await saveOne<ImageItem>()).caption).toBe("A caption\n\nWhy I kept this");
});

test("a gallery made from a link keeps the typed note and the source", async () => {
  await openLinkWithNote();
  attach(image("one.png", 1), image("two.png", 2));
  fireEvent.click(await screen.findByRole("radio", { name: /One image item/ }));
  expect(screen.getByLabelText("Your note (optional)")).toHaveValue("Why I kept this");
  const saved = await saveOne<ImageItem>();
  expect(saved).toMatchObject({ caption: "Why I kept this", sourceUrl: URL_TEXT });
  expect(saved.assetIds).toHaveLength(2);
});

test.each([
  ["", "Why I kept this"],
  ["An older caption", "An older caption\n\nWhy I kept this"],
  ["Why I kept this", "Why I kept this"],
])("an image already saved with the caption '%s' gains the typed note", async (caption, expected) => {
  const file = image("one.png", 1);
  await createImage({ assets: [{ bytes: new Uint8Array(await file.arrayBuffer()), mimeType: file.type }], caption });
  await openLinkWithNote();
  attach(file);
  await screen.findByLabelText("1 image attached");
  expect(await saveOne<ImageItem>()).toMatchObject({ caption: expected, sourceUrl: URL_TEXT });
});

test("an image already saved from another page keeps its source and gains the typed link and note", async () => {
  const file = image("one.png", 1);
  await createImage({ assets: [{ bytes: new Uint8Array(await file.arrayBuffer()), mimeType: file.type }], sourceUrl: "https://example.com/first" });
  await openLinkWithNote();
  attach(file);
  await screen.findByLabelText("1 image attached");
  expect(await saveOne<ImageItem>()).toMatchObject({ caption: `${URL_TEXT}\n\nWhy I kept this`, sourceUrl: "https://example.com/first" });
});

test.each(["typed", "pasted"])("saving images separately keeps a note beside a %s link instead of closing", async (link) => {
  if (link === "pasted") vi.mocked(readClipboardImageAndText).mockResolvedValue({ image: null, text: URL_TEXT });
  await openDrawer();
  if (link === "typed") type("Link, note, or image", URL_TEXT);
  await screen.findByLabelText("Your note (optional)");
  type("Your note (optional)", "Why I kept this");
  attach(image("one.png", 1), image("two.png", 2));
  fireEvent.click(await screen.findByRole("radio", { name: /Separate image items/ }));
  await save();
  expect(await screen.findByText("2 files saved. Your draft is still here.")).toBeVisible();
  expect(screen.queryByText("Saved to your library.")).toBeNull();
  const drawer = within(screen.getByRole("dialog", { name: "Save to Keepall" }));
  expect(drawer.getByLabelText("Link, note, or image")).toHaveValue(URL_TEXT);
  expect(drawer.getByLabelText("Your note (optional)")).toHaveValue("Why I kept this");
  expect(await listItems()).toHaveLength(2);
});

const badImage = () => new File([], "bad.png", { type: "image/png" });
const textFile = () => new File(["File text"], "good.txt", { type: "text/plain" });
const drawer = () => screen.queryByRole("dialog", { name: "Save to Keepall" });

async function openWithClipboard(text: string) {
  vi.mocked(readClipboardImageAndText).mockResolvedValue({ image: null, text });
  await openDrawer();
  await waitFor(() => expect(screen.getByLabelText("Link, note, or image")).toHaveValue(text));
}

async function alreadySaved(input: { caption?: string; sourceUrl?: string } = {}) {
  const file = image("one.png", 1);
  await createImage({ assets: [{ bytes: new Uint8Array(await file.arrayBuffer()), mimeType: file.type }], ...input });
  return file;
}

async function attachOne(file: File) {
  attach(file);
  await screen.findByLabelText("1 image attached");
}

test("a clipboard link counts as used once it has a note, so a video keeps both", async () => {
  await openWithClipboard(URL_TEXT);
  type("Your note (optional)", "Why I kept this");
  attach(video());
  expect(await screen.findByLabelText("Notes (optional)")).toHaveValue(`${URL_TEXT}\n\nWhy I kept this`);
  fireEvent.click(screen.getByRole("button", { name: "Remove video" }));
  expect(screen.getByLabelText("Link, note, or image")).toHaveValue(URL_TEXT);
  expect(screen.getByLabelText("Your note (optional)")).toHaveValue("Why I kept this");
});

test.each([
  ["a caption", "My caption", {}, { caption: "My caption", sourceUrl: "" }],
  ["a caption beside an older one", "My caption", { caption: "Older" }, { caption: "Older\n\nMy caption", sourceUrl: "" }],
  ["the same caption again", "One\n\nTwo", { caption: "One\n\nTwo" }, { caption: "One\n\nTwo", sourceUrl: "" }],
  ["a source link", URL_TEXT, {}, { caption: "", sourceUrl: URL_TEXT }],
  ["a second source link", URL_TEXT, { sourceUrl: "https://example.com/first" }, { caption: URL_TEXT, sourceUrl: "https://example.com/first" }],
])("an image already saved gains %s typed for it", async (_name, typed, stored, expected) => {
  const file = await alreadySaved(stored);
  await openDrawer();
  type("Link, note, or image", typed);
  await attachOne(file);
  expect(await saveOne<ImageItem>()).toMatchObject(expected);
});

test.each(["Clipboard text", URL_TEXT])("an image already saved doesn't gain clipboard text nobody typed (%s)", async (text) => {
  const file = await alreadySaved({ caption: "Older" });
  await openWithClipboard(text);
  await attachOne(file);
  expect(await saveOne<ImageItem>()).toMatchObject({ caption: "Older", sourceUrl: "" });
});

test("a link's note stays in sight and is saved when the link becomes plain text", async () => {
  await openLinkWithNote();
  type("Link, note, or image", "Plain text now");
  expect(screen.getByLabelText("Your note (optional)")).toHaveValue("Why I kept this");
  expect(screen.getAllByRole("button", { name: "Markdown" })).toHaveLength(1);
  type("Your note (optional)", "");
  type("Your note (optional)", "Line one\n  indented");
  expect(await saveOne<NoteItem>()).toMatchObject({ type: "note", content: "Plain text now\n\nLine one\n  indented" });
});

test("a link's note is saved after its image is captioned and removed", async () => {
  await openLinkWithNote();
  await attachOne(image("one.png", 1));
  type("Optional source URL or caption", "A caption");
  fireEvent.click(screen.getByRole("button", { name: "Remove all images" }));
  expect(screen.getByLabelText("Your note (optional)")).toHaveValue("Why I kept this");
  expect((await saveOne<NoteItem>()).content).toBe("A caption\n\nWhy I kept this");
});

test("a link's note left on its own after separate images is shown and saved as a note", async () => {
  await openLinkWithNote();
  type("Link, note, or image", "");
  attach(image("one.png", 1), image("two.png", 2));
  fireEvent.click(await screen.findByRole("radio", { name: /Separate image items/ }));
  await save();
  expect(await screen.findByText("2 files saved. Your draft is still here.")).toBeVisible();
  expect(screen.getByLabelText("Your note (optional)")).toHaveValue("Why I kept this");
  expect(screen.getByText("Saving as note")).toBeVisible();
  await save();
  await screen.findByText("Saved to your library.");
  const notes = (await listItems()).filter((item) => item.type === "note");
  expect(notes.map((note) => note.content)).toEqual(["Why I kept this"]);
});

test("a link without a note shows no note field once it is plain text", async () => {
  await openLinkWithNote();
  type("Your note (optional)", "");
  type("Link, note, or image", "Plain text now");
  expect(screen.queryByLabelText("Your note (optional)")).toBeNull();
});

test("Done after a partly failed batch brings typed text back, with the batch's tags and collection", async () => {
  await openLinkWithNote();
  fireEvent.change(screen.getByRole("textbox", { name: "Tags" }), { target: { value: "Reference" } });
  fireEvent.change(screen.getByRole("textbox", { name: "Collection" }), { target: { value: "Reading" } });
  attach(badImage(), textFile());
  await screen.findByRole("region", { name: "Selected files" });
  await save();
  fireEvent.click(await screen.findByRole("button", { name: "Done" }));
  expect(await screen.findByText("1 file saved. Your draft is still here.")).toBeVisible();
  expect(screen.getByLabelText("Link, note, or image")).toHaveValue(URL_TEXT);
  expect(screen.getByLabelText("Your note (optional)")).toHaveValue("Why I kept this");
  expect(screen.queryByRole("region", { name: "Selected files" })).toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByRole("textbox", { name: "Tags" })).toHaveValue("Reference");
  expect(screen.getByRole("textbox", { name: "Collection" })).toHaveValue("Reading");
  expect(screen.getByRole("textbox", { name: "Collection" })).toBeEnabled();
  // The second click of a double-click on Done lands on Cancel, which discards at once.
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }), { detail: 2 });
  expect(screen.getByLabelText("Link, note, or image")).toHaveValue(URL_TEXT);
});

test("Done after separate images clears them and keeps the caption that was typed", async () => {
  await openDrawer();
  type("Link, note, or image", "A caption");
  attach(image("one.png", 1), image("two.png", 2));
  fireEvent.click(await screen.findByRole("radio", { name: /Separate image items/ }));
  const add = IDBObjectStore.prototype.add;
  let failed = false;
  vi.spyOn(IDBObjectStore.prototype, "add").mockImplementation(function (this: IDBObjectStore, value, key) {
    if (this.name === "items" && !failed) { failed = true; throw new DOMException("Full", "QuotaExceededError"); }
    return add.call(this, value, key);
  });
  await save();
  fireEvent.click(await screen.findByRole("button", { name: "Done" }));
  expect(await screen.findByLabelText("Link, note, or image")).toHaveValue("A caption");
  expect(screen.queryByLabelText(/images? attached/)).toBeNull();
  vi.mocked(IDBObjectStore.prototype.add).mockRestore();
});

test.each(["", "Clipboard text"])("Done after a partly failed batch closes the drawer when nothing was typed (clipboard '%s')", async (text) => {
  await openWithClipboard(text);
  attach(badImage(), textFile());
  await screen.findByRole("region", { name: "Selected files" });
  await save();
  fireEvent.click(await screen.findByRole("button", { name: "Done" }));
  await waitFor(() => expect(drawer()).toBeNull());
});

const reloadAsks = () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));

test.each([
  ["a video", video, "Remove video", { type: "video" }],
  ["an image", () => image("one.png", 1), "Remove all images", { type: "image" }],
  ["a text document", () => new File(["Document text"], "open.txt", { type: "text/plain" }), null, { type: "document", sourceFileName: "open.txt" }],
  ["a blank text document", () => new File([" \n"], "open.txt", { type: "text/plain" }), null, { type: "document", sourceFileName: "open.txt" }],
] as const)("Done after a partly failed batch keeps %s attached beside it, ready to save", async (_name, file, removeButton, expected) => {
  await openDrawer();
  attach(file());
  const attached = () => removeButton ? screen.findByRole("button", { name: removeButton }) : screen.findByText("open.txt");
  await attached();
  attach(badImage(), textFile());
  await screen.findByRole("region", { name: "Selected files" });
  await save();
  fireEvent.click(await screen.findByRole("button", { name: "Done" }));
  expect(await screen.findByText("1 file saved. Your draft is still here.")).toBeVisible();
  expect(await attached()).toBeVisible();
  expect(screen.queryByRole("region", { name: "Selected files" })).toBeNull();
  await save();
  await screen.findByText("Saved to your library.");
  const items = await listItems();
  expect(items).toHaveLength(2);
  expect(items).toContainEqual(expect.objectContaining(expected));
});

test("a reload asks while untouched clipboard text is being saved, and not before or after", async () => {
  await openWithClipboard("Clipboard text");
  expect(reloadAsks()).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByRole("button", { name: "Saving…" });
  expect(reloadAsks()).toBe(true);
  await screen.findByText("Saved to your library.");
  expect(reloadAsks()).toBe(false);
});

test("a reload asks while bookmarks are being imported, and not while their options are open or once they are in", async () => {
  render(<BookmarksImport onBusyChange={() => {}} />);
  const bookmarks = new File([`<!DOCTYPE NETSCAPE-Bookmark-file-1><DL><p><DT><A HREF="${URL_TEXT}">An article</A></DL>`], "bookmarks.html", { type: "text/html" });
  fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [bookmarks] } });
  const options = await screen.findByRole("dialog");
  expect(reloadAsks()).toBe(false);
  fireEvent.click(within(options).getByRole("button", { name: "Import bookmarks" }));
  expect(reloadAsks()).toBe(true);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(await listItems()).toHaveLength(1);
  expect(reloadAsks()).toBe(false);
});
