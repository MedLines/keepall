import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import type { ImageItem } from "@/domain/image";
import type { VideoItem } from "@/domain/video";
import { createImage, listItems } from "@/persistence/items";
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
