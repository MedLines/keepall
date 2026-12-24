import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createNote, listItems } from "@/persistence/items";
import { createCollection, listCollections } from "@/persistence/collections";
import { listTags } from "@/persistence/tags";
import { Button } from "@/components/ui/primitives/button";
import { CLIPBOARD_READ_TIMEOUT_MS, CaptureHost } from "./capture-host";
import { OPEN_CAPTURE_EVENT } from "./capture-events";
import { readClipboardImageAndText } from "./read-clipboard-capture";

// What a person does before the clipboard has answered. Everything saves to the test's own IndexedDB.
vi.mock("./read-clipboard-capture", () => ({ readClipboardImageAndText: vi.fn() }));

type Clipboard = Awaited<ReturnType<typeof readClipboardImageAndText>>;
let answer: (clipboard: Clipboard) => Promise<void>;

beforeEach(() => {
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
  vi.mocked(readClipboardImageAndText).mockReset().mockImplementation(() => new Promise((resolve) => {
    answer = async (clipboard) => {
      resolve(clipboard);
      await act(() => new Promise((done) => setTimeout(done, 30)));
    };
  }));
});
afterEach(() => { vi.useRealTimers(); });

const drawer = () => screen.queryByRole("dialog", { name: "Save to Keepall" });
const field = () => screen.getByLabelText("Link, note, or image");
const png = (name = "one.png") => new File([new Uint8Array([1, 80, 78, 71])], name, { type: "image/png" });
const type = (value: string) => fireEvent.change(field(), { target: { value } });
const discardQuestion = () => screen.queryByRole("dialog", { name: "Discard unsaved changes?" });
const TEXT: Clipboard = { image: null, text: "Clipboard text" };

function open() {
  const view = render(<CaptureHost />);
  fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
  return view;
}

/** An image whose bytes arrive only when released. */
function slowImage() {
  const file = png();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const read = file.arrayBuffer.bind(file);
  file.arrayBuffer = async () => { await gate; return read(); };
  // The drawer wraps a clipboard blob in a File, so the wrapper has to wait too.
  vi.spyOn(File.prototype, "arrayBuffer").mockImplementationOnce(() => file.arrayBuffer());
  return { file, release: async () => { release(); await act(() => new Promise((done) => setTimeout(done, 30))); } };
}

async function savedNotes() {
  await screen.findByText("Saved to your library.");
  return (await listItems()).map((item) => item.type === "note" ? item.content : item.type);
}

test("the field takes focus and typing at once, and a late clipboard answer is ignored", async () => {
  open();
  expect(field()).toBeEnabled();
  await waitFor(() => expect(field()).toHaveFocus());
  type("h");
  type("hello");
  await answer(TEXT);
  expect(field()).toHaveValue("hello");
  fireEvent.keyDown(field(), { key: "Escape" });
  expect(await screen.findByRole("dialog", { name: "Discard unsaved changes?" })).toBeVisible();
});

test("without input the clipboard fills the field, announces it, and closing doesn't ask", async () => {
  open();
  const announcement = () => screen.getAllByRole("status").map((status) => status.textContent);
  expect(announcement()).toEqual([""]);
  await answer(TEXT);
  expect(field()).toHaveValue("Clipboard text");
  expect(field()).toHaveFocus();
  expect(announcement()).toEqual(["Added from your clipboard."]);
  fireEvent.keyDown(field(), { key: "Escape" });
  await waitFor(() => expect(drawer()).toBeNull());
  expect(discardQuestion()).toBeNull();
});

test("text being composed with an input method isn't replaced by the clipboard", async () => {
  open();
  fireEvent.compositionStart(field());
  await answer(TEXT);
  expect(field()).toHaveValue("");
  type("你好");
  fireEvent.compositionEnd(field());
  expect(field()).toHaveValue("你好");
});

test("an image pasted at once is attached alone, and counts as unsaved", async () => {
  open();
  fireEvent.paste(field(), { clipboardData: { items: [{ type: "image/png", getAsFile: () => png() }] } });
  await answer({ image: png("clipboard.png"), text: "Clipboard text" });
  expect(await screen.findByLabelText("1 image attached")).toBeVisible();
  expect(screen.getByLabelText("Optional source URL or caption")).toHaveValue("");
  fireEvent.keyDown(screen.getByLabelText("Optional source URL or caption"), { key: "Escape" });
  expect(await screen.findByRole("dialog", { name: "Discard unsaved changes?" })).toBeVisible();
});

test.each([
  ["an image", () => [png()], () => screen.findByLabelText("1 image attached")],
  ["a text file", () => [new File(["File text"], "a.txt", { type: "text/plain" })], () => screen.findByText("a.txt")],
  ["several files", () => [png(), new File(["File text"], "a.txt", { type: "text/plain" })], () => screen.findByRole("region", { name: "Selected files" })],
] as const)("%s picked at once is kept without the clipboard's text", async (_name, files, shown) => {
  open();
  fireEvent.change(screen.getByLabelText("Choose files"), { target: { files: files() } });
  await answer(TEXT);
  expect(await shown()).toBeVisible();
  expect(screen.queryByDisplayValue(/Clipboard text/)).toBeNull();
});

test("a format chosen at once is kept without the clipboard's text", async () => {
  open();
  fireEvent.click(screen.getByRole("button", { name: "Markdown" }));
  await answer(TEXT);
  expect(screen.getByRole("button", { name: "Markdown" })).toHaveAttribute("aria-pressed", "true");
  expect(field()).toHaveValue("");
});

test("typing while a clipboard image is still being prepared keeps the text and drops the image", async () => {
  const image = slowImage();
  open();
  await answer({ image: image.file, text: "" });
  expect(screen.getByText(/^Adding images/)).toBeVisible();
  expect(field()).toBeEnabled();
  type("My thought");
  expect(screen.queryByText(/^Adding images/)).toBeNull();
  await image.release();
  expect(screen.queryByLabelText("1 image attached")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await savedNotes()).toEqual(["My thought"]);
});

test("a clipboard image nobody interrupted is attached as before", async () => {
  const image = slowImage();
  open();
  await answer({ image: image.file, text: "" });
  await image.release();
  expect(screen.getByLabelText("1 image attached")).toBeVisible();
  fireEvent.keyDown(screen.getByLabelText("Optional source URL or caption"), { key: "Escape" });
  await waitFor(() => expect(drawer()).toBeNull());
});

test("Ctrl+Enter during the read saves typed text, and does nothing without any", async () => {
  open();
  fireEvent.keyDown(field(), { key: "Enter", ctrlKey: true });
  expect(screen.queryByRole("alert")).toBeNull();
  type("Quick thought");
  fireEvent.keyDown(field(), { key: "Enter", ctrlKey: true });
  expect(await savedNotes()).toEqual(["Quick thought"]);
});

test("Escape during the read closes the drawer, and the late answer doesn't reach the next one", async () => {
  open();
  const late = answer;
  fireEvent.keyDown(field(), { key: "Escape" });
  await waitFor(() => expect(drawer()).toBeNull());
  fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
  await late(TEXT);
  expect(field()).toHaveValue("");
  type("Second draft");
  expect(field()).toHaveValue("Second draft");
});

test("a tag typed during the read keeps its text and focus when the clipboard fills the field", async () => {
  await createCollection({ name: "Reading" });
  open();
  await waitFor(() => expect(field()).toHaveFocus());
  const tags = screen.getByRole("textbox", { name: "Tags" });
  expect(tags).toBeEnabled();
  expect(screen.getByRole("textbox", { name: "Collection" })).toBeEnabled();
  act(() => tags.focus());
  fireEvent.change(tags, { target: { value: "Refer" } });
  await answer(TEXT);
  expect(field()).toHaveValue("Clipboard text");
  expect(tags).toHaveValue("Refer");
  expect(tags).toHaveFocus();
});

test("a tag and a collection chosen during the read are saved with what the clipboard brings", async () => {
  open();
  const save = screen.getByRole("button", { name: "Save" });
  await waitFor(() => expect(field()).toHaveFocus());
  fireEvent.change(screen.getByRole("textbox", { name: "Tags" }), { target: { value: "Reference" } });
  fireEvent.keyDown(screen.getByRole("textbox", { name: "Tags" }), { key: "Enter" });
  fireEvent.change(screen.getByRole("textbox", { name: "Collection" }), { target: { value: "Reading" } });
  fireEvent.keyDown(screen.getByRole("textbox", { name: "Collection" }), { key: "Enter" });
  expect(save).toBeDisabled();
  await answer(TEXT);
  expect(save).toBeEnabled();
  fireEvent.keyDown(field(), { key: "Escape" });
  fireEvent.click(await screen.findByRole("button", { name: "Keep editing" }));
  fireEvent.click(save);
  expect(await savedNotes()).toEqual(["Clipboard text"]);
  const [item] = await listItems();
  const named = async (list: Promise<{ id: string; name: string }[]>, ids: string[]) => (await list).filter(({ id }) => ids.includes(id)).map(({ name }) => name);
  expect(await named(listTags(), item.tagIds)).toEqual(["Reference"]);
  expect(await named(listCollections(), item.collectionIds)).toEqual(["Reading"]);
});

test("bulk import opens while a clipboard image is still being prepared, and drops it", async () => {
  const image = slowImage();
  open();
  await answer({ image: image.file, text: "Clipboard text" });
  fireEvent.click(screen.getByRole("button", { name: "Bulk import" }));
  const bulk = await screen.findByRole("dialog", { name: "Bulk import" });
  await image.release();
  fireEvent.click(within(bulk).getByRole("button", { name: "Done" }));
  expect(screen.queryByLabelText("1 image attached")).toBeNull();
  expect(field()).toHaveValue("");
});

test("typing after the read timed out isn't touched by its answer", async () => {
  vi.useFakeTimers();
  open();
  await act(() => vi.advanceTimersByTimeAsync(CLIPBOARD_READ_TIMEOUT_MS));
  vi.useRealTimers();
  type("Typed");
  await answer(TEXT);
  expect(field()).toHaveValue("Typed");
});

test("a drawer opened again right after a save starts empty", async () => {
  await createNote({ content: "Already here", format: "plain" });
  open();
  type("First");
  fireEvent.change(screen.getByRole("textbox", { name: "Tags" }), { target: { value: "Old" } });
  fireEvent.click(screen.getByRole("button", { name: "Markdown" }));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByText("Saved to your library.");
  act(() => { window.dispatchEvent(new Event(OPEN_CAPTURE_EVENT)); });
  await answer({ image: null, text: "" });
  expect(field()).toHaveValue("");
  expect(screen.getByRole("textbox", { name: "Tags" })).toHaveValue("");
  expect(screen.getByRole("button", { name: "Markdown" })).toHaveAttribute("aria-pressed", "false");
});

test("the field has focus before the next frame, and closing still returns it to where it was", async () => {
  render(<><Button>Opener</Button><CaptureHost /></>);
  const opener = screen.getByRole("button", { name: "Opener" });
  opener.focus();
  const frames = vi.spyOn(window, "requestAnimationFrame").mockReturnValue(0);
  fireEvent.keyDown(opener, { key: "k", code: "KeyK", altKey: true });
  await act(async () => {});
  expect(field()).toHaveFocus();
  frames.mockRestore();
  fireEvent.keyDown(field(), { key: "Escape" });
  await waitFor(() => expect(drawer()).toBeNull());
  await waitFor(() => expect(opener).toHaveFocus());
});
