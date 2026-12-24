import { deferred, pickVideo, openDraft, resetCaptureHostMocks } from "./capture-host-test-helpers";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { buildImageFromAssetIds } from "@/domain/image";
import { buildLink } from "@/domain/link";
import { buildNote } from "@/domain/note";
import { applyItemOrg } from "@/persistence/apply-item-org";
import { listCollections } from "@/persistence/collections";
import { createOrReuseLink, createNote, createImage } from "@/persistence/items";
import { importFiles } from "@/persistence/file-import";
import { createDocument } from "@/persistence/documents";
import { CLIPBOARD_READ_TIMEOUT_MS, CaptureHost, isCaptureOpenShortcut } from "./capture-host";
import { readClipboardImageAndText } from "./read-clipboard-capture";
import { prepareLocalVideo } from "./prepare-local-video";
import { openBulkImportDialog, openCaptureDialog, setCaptureCollectionName } from "./capture-events";

describe("isCaptureOpenShortcut", () => {
  test("matches Alt/Option+K and rejects Ctrl+K or Cmd+K", () => {
    expect(
      isCaptureOpenShortcut(
        new KeyboardEvent("keydown", { altKey: true, code: "KeyK" }),
      ),
    ).toBe(true);
    expect(
      isCaptureOpenShortcut(
        new KeyboardEvent("keydown", { ctrlKey: true, code: "KeyK" }),
      ),
    ).toBe(false);
    expect(
      isCaptureOpenShortcut(
        new KeyboardEvent("keydown", { metaKey: true, code: "KeyK" }),
      ),
    ).toBe(false);
  });
});

describe("CaptureHost", () => {
  beforeEach(() => {
    resetCaptureHostMocks();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test("a clipboard read that never settles leaves the drawer usable, allows Save after the timeout and ignores a late result", async () => {
    const clipboard = deferred<{ image: Blob | null; text: string }>();
    vi.mocked(readClipboardImageAndText).mockReturnValue(clipboard.promise);
    vi.useFakeTimers();
    render(<CaptureHost />);
    act(() => openCaptureDialog());
    const input = screen.getByLabelText("Link, note, or image");
    const save = screen.getByRole("button", { name: "Save" });
    expect(input).toBeEnabled();
    expect(save).toBeDisabled();
    expect(readClipboardImageAndText).toHaveBeenCalledOnce();
    await act(() => vi.advanceTimersByTimeAsync(CLIPBOARD_READ_TIMEOUT_MS - 1));
    expect(save).toBeDisabled();
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(input).toBeEnabled();
    expect(screen.getByRole("button", { name: "Add files" })).toBeEnabled();
    expect(save).toBeEnabled();
    await act(async () => clipboard.resolve({ image: null, text: "Late clipboard" }));
    expect(input).toHaveValue("");
    fireEvent.change(input, { target: { value: "Typed note" } });
    expect(input).toHaveValue("Typed note");
  });

  test("skips the clipboard read when the page does not have focus", async () => {
    vi.mocked(document.hasFocus).mockReturnValue(false);
    vi.mocked(readClipboardImageAndText).mockResolvedValue({ image: null, text: "Clipboard note" });
    render(<CaptureHost />);
    act(() => openCaptureDialog());
    const input = await screen.findByLabelText("Link, note, or image");
    await waitFor(() => expect(input).toBeEnabled());
    expect(readClipboardImageAndText).not.toHaveBeenCalled();
    expect(input).toHaveValue("");
  });

  test("bulk import opens immediately while clipboard access is pending and ignores a late clipboard result", async () => {
    const clipboard = deferred<{ image: Blob | null; text: string }>();
    vi.mocked(readClipboardImageAndText).mockReturnValue(clipboard.promise);
    render(<CaptureHost />);
    act(() => openCaptureDialog());
    const bulkButton = await screen.findByRole("button", { name: "Bulk import" });
    expect(bulkButton).toBeEnabled();
    fireEvent.click(bulkButton);
    expect(await screen.findByRole("dialog", { name: "Bulk import" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Import files" })).toBeEnabled();
    await act(async () => clipboard.resolve({ image: null, text: "Stale clipboard" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.getByLabelText("Link, note, or image")).toHaveValue("");
  });

  test("a clipboard result that lands after bulk import opened cannot mark typed text as untouched clipboard text", async () => {
    const clipboard = deferred<{ image: Blob | null; text: string }>();
    vi.mocked(readClipboardImageAndText).mockReturnValue(clipboard.promise);
    render(<CaptureHost />);
    act(() => openCaptureDialog());
    fireEvent.click(await screen.findByRole("button", { name: "Bulk import" }));
    fireEvent.click(await screen.findByRole("button", { name: "Done" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Bulk import" })).toBeNull());
    const input = screen.getByLabelText("Link, note, or image");
    fireEvent.change(input, { target: { value: "My note" } });
    await act(async () => clipboard.resolve({ image: null, text: "Stale clipboard" }));
    pickVideo(new File(["File content"], "note.md"));
    expect(await screen.findByLabelText("Markdown content")).toHaveValue("My note\n\nFile content");
  });

  test("canceling a running file import keeps saved results and offers to continue only remaining files", async () => {
    await openDraft("");
    const files = [new File(["First"], "first.txt"), new File(["Second"], "second.txt")];
    fireEvent.change(screen.getByLabelText("Choose files"), { target: { files } });
    await screen.findByRole("region", { name: "Selected files" });
    vi.mocked(importFiles).mockImplementationOnce((_files, options) => {
      const result = { fileName: "first.txt", status: "saved" as const, itemId: "first" };
      options.onProgress?.(1, result);
      return new Promise(resolve => options.signal!.addEventListener("abort", () => resolve({ results: [result], cancelled: true }), { once: true }));
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const progress = await screen.findByRole("dialog", { name: "Importing files" });
    fireEvent.click(within(progress).getByRole("button", { name: "Cancel import" }));
    expect(await screen.findByText(/Import canceled\. 1 saved, 0 failed, 1 not imported/)).toBeVisible();
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Importing files" })).toBeNull());
    vi.mocked(importFiles).mockResolvedValueOnce({ results: [{ fileName: "second.txt", status: "saved", itemId: "second" }] });
    fireEvent.click(screen.getByRole("button", { name: "Continue import" }));
    await waitFor(() => expect(importFiles).toHaveBeenLastCalledWith([files[1]], expect.anything()));
  });

  for (const opener of ["shortcut", "button"] as const) {
    test(`defaults ${opener} capture to the active folder and allows overriding it`, async () => {
      vi.mocked(listCollections).mockResolvedValue([
        { id: "reading", name: "Reading", createdAt: 1, pinnedItemIds: [] },
      ]);
      vi.mocked(createNote).mockResolvedValue(buildNote({ content: "In this folder" }, { id: "new", now: 1 }));
      setCaptureCollectionName("Reading");
      render(<CaptureHost />);
      if (opener === "shortcut") fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
      else openCaptureDialog();
      const input = await screen.findByLabelText("Link, note, or image");
      await waitFor(() => expect(input).not.toBeDisabled());
      await waitFor(() => expect(screen.getByRole("button", { name: "Reading" })).toHaveAttribute("aria-pressed", "true"));
      fireEvent.click(screen.getByRole("button", { name: "Unsorted" }));
      expect(screen.getByRole("button", { name: "Unsorted" })).toHaveAttribute("aria-pressed", "true");
      fireEvent.click(screen.getByRole("button", { name: "Reading" }));
      fireEvent.change(input, { target: { value: "In this folder" } });
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
      await waitFor(() => expect(applyItemOrg).toHaveBeenCalledWith("new", { tagNames: [], collectionName: "Reading" }));
    });
  }

  test("clipboard prefill and the initial folder are pristine, and text reversion clears dirty state", async () => {
    setCaptureCollectionName("Reading");
    vi.mocked(readClipboardImageAndText).mockResolvedValue({ image: null, text: "Clipboard note" });
    const input = await openDraft("Changed");
    fireEvent.change(input, { target: { value: "Clipboard note" } });
    fireEvent.keyDown(input, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Save to Keepall" })).toBeNull());
    expect(screen.queryByRole("dialog", { name: "Discard unsaved changes?" })).toBeNull();
  });

  test("organization changes on a note guard dismissal and footer Cancel still discards immediately", async () => {
    const input = await openDraft("Unfinished note");
    fireEvent.change(screen.getByRole("textbox", { name: "Tags" }), { target: { value: "Unsubmitted tag" } });
    fireEvent.keyDown(input, { key: "Escape" });
    const confirmation = await screen.findByRole("dialog", { name: "Discard unsaved changes?" });
    fireEvent.click(within(confirmation).getByRole("button", { name: "Keep editing" }));
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Tags" })).toHaveValue("Unsubmitted tag"));
    fireEvent.click(screen.getByRole("button", { name: /^Cancel$/ }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Save to Keepall" })).toBeNull());
    expect(createNote).not.toHaveBeenCalled();
  });

  test("an empty drawer has no type controls and closes without confirmation despite organization changes", async () => {
    const input = await openDraft("");
    expect(screen.getByRole("button", { name: "Add files" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Add image" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add video" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Note" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Link" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Change type" })).toBeNull();
    expect(screen.queryByText(/Saving as (note|link)/)).toBeNull();
    fireEvent.change(screen.getByRole("textbox", { name: "Tags" }), { target: { value: "Unsubmitted tag" } });
    fireEvent.change(input, { target: { value: "  \n " } });
    fireEvent.keyDown(input, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Save to Keepall" })).toBeNull());
    expect(screen.queryByRole("dialog", { name: "Discard unsaved changes?" })).toBeNull();
  });

  test("clearing a note leaves no content to discard", async () => {
    const input = await openDraft("Temporary note");
    fireEvent.change(input, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Close drawer" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Save to Keepall" })).toBeNull());
    expect(screen.queryByRole("dialog", { name: "Discard unsaved changes?" })).toBeNull();
  });

  test("the saving type follows the text and exposes an override only for a URL", async () => {
    const input = await openDraft("My note");
    expect(screen.getByText("Saving as note")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Change type" })).toBeNull();
    fireEvent.change(input, { target: { value: "https://example.com/reference" } });
    expect(screen.getByText("Saving as link")).toBeVisible();
    expect(screen.getByRole("button", { name: "Change type" })).toBeEnabled();
    expect(screen.getByLabelText("Your note (optional)")).toBeVisible();
    fireEvent.change(input, { target: { value: "  " } });
    expect(screen.queryByText(/Saving as (link|note)/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Change type" })).toBeNull();
  });

  test.each(["", "Keep this context"])("Change type saves a URL as note text with its context '%s' without creating a link", async (context) => {
    const url = "https://example.com/reference";
    await openDraft(url);
    if (context) fireEvent.change(screen.getByLabelText("Your note (optional)"), { target: { value: context } });
    vi.mocked(createNote).mockResolvedValue(buildNote({ content: url }, { id: "url-note", now: 1 }));
    fireEvent.click(screen.getByRole("button", { name: "Change type" }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "Save as note" }));
    expect(screen.getByText("Saving as note")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(createNote).toHaveBeenCalledWith({ content: context ? `${url}\n\n${context}` : url }));
    expect(createOrReuseLink).not.toHaveBeenCalled();
  });

  test("changing a URL back to link keeps its personal note and saves both together", async () => {
    const url = "https://example.com/reference";
    await openDraft(url);
    fireEvent.change(screen.getByLabelText("Your note (optional)"), { target: { value: "Keep this context" } });
    fireEvent.click(screen.getByRole("button", { name: "Change type" }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "Save as note" }));
    fireEvent.click(screen.getByRole("button", { name: "Change type" }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "Save as link" }));
    expect(screen.getByLabelText("Your note (optional)")).toHaveValue("Keep this context");
    vi.mocked(createOrReuseLink).mockResolvedValue({ link: buildLink({ url }, { id: "link", now: 1 }), created: true });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(createOrReuseLink).toHaveBeenCalledWith({ url, noteContent: "Keep this context" }));
  });

  test("loads one text file into the editor, saves its edited text, and closes the drawer", async () => {
    await openDraft("");
    vi.mocked(createDocument).mockResolvedValue({ id: "doc" } as Awaited<ReturnType<typeof createDocument>>);
    pickVideo(new File(["Original text"], "note.txt"));
    const content = await screen.findByLabelText("Text content");
    expect(content).toHaveValue("Original text");
    expect(screen.queryByRole("dialog", { name: "Add files" })).toBeNull();
    fireEvent.change(content, { target: { value: "Edited text" } });
    vi.useFakeTimers({ shouldAdvanceTime: true });
    fireEvent.click(screen.getByRole("button", { name: /^Save$/ }));
    await waitFor(() => expect(createDocument).toHaveBeenCalledWith({ fileName: "note.txt", bytes: new TextEncoder().encode("Edited text") }));
    expect(await screen.findByText("Saved to your library.")).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(800));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Save to Keepall" })).toBeNull());
  });

  test.each(["txt", "md"])("importing a %s file replaces untouched clipboard text and saves only the file", async (extension) => {
    vi.mocked(readClipboardImageAndText).mockResolvedValueOnce({ image: null, text: "Old clipboard text" });
    vi.mocked(createDocument).mockResolvedValue({ id: "doc" } as Awaited<ReturnType<typeof createDocument>>);
    render(<CaptureHost />);
    fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
    await waitFor(() => expect(screen.getByLabelText("Link, note, or image")).toHaveValue("Old clipboard text"));
    pickVideo(new File(["File content"], `note.${extension}`));
    expect(await screen.findByLabelText(extension === "md" ? "Markdown content" : "Text content")).toHaveValue("File content");
    fireEvent.click(screen.getByRole("button", { name: /^Save$/ }));
    await waitFor(() => expect(createDocument).toHaveBeenCalledOnce());
    expect(new TextDecoder().decode(vi.mocked(createDocument).mock.calls[0][0].bytes)).toBe("File content");
  });

  test("importing a file preserves text the user edited, even if it matches the original clipboard", async () => {
    vi.mocked(readClipboardImageAndText).mockResolvedValueOnce({ image: null, text: "Keep this text" });
    render(<CaptureHost />);
    fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
    const input = await screen.findByLabelText("Link, note, or image");
    await waitFor(() => expect(input).toHaveValue("Keep this text"));
    fireEvent.change(input, { target: { value: "My edit" } });
    fireEvent.change(input, { target: { value: "Keep this text" } });
    pickVideo(new File(["File content"], "note.md"));
    expect(await screen.findByLabelText("Markdown content")).toHaveValue("Keep this text\n\nFile content");
  });

  test("importing text replaces untouched clipboard text while keeping attached images", async () => {
    vi.mocked(readClipboardImageAndText).mockResolvedValueOnce({ image: null, text: "https://old-clipboard.example" });
    vi.mocked(createImage).mockResolvedValue(buildImageFromAssetIds({ assetIds: ["asset"] }, { id: "combined", now: 1 }));
    render(<CaptureHost />);
    fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
    await waitFor(() => expect(screen.getByLabelText("Link, note, or image")).toHaveValue("https://old-clipboard.example"));
    pickVideo(new File([new Uint8Array([137, 80, 78, 71])], "photo.png", { type: "image/png" }));
    await screen.findByLabelText("1 image attached");
    pickVideo(new File(["# File text"], "note.md"));
    expect(await screen.findByLabelText("Text beneath images")).toHaveValue("# File text");
    expect(screen.getByLabelText("1 image attached")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /^Save$/ }));
    await waitFor(() => expect(createImage).toHaveBeenCalledWith(expect.objectContaining({ caption: "# File text", sourceUrl: undefined })));
  });

  test("importing a file preserves a personal note written beside an untouched clipboard URL", async () => {
    vi.mocked(readClipboardImageAndText).mockResolvedValueOnce({ image: null, text: "https://old-clipboard.example" });
    render(<CaptureHost />);
    fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
    await waitFor(() => expect(screen.getByLabelText("Link, note, or image")).toHaveValue("https://old-clipboard.example"));
    fireEvent.change(screen.getByLabelText("Your note (optional)"), { target: { value: "My own note" } });
    pickVideo(new File(["# File text"], "note.md"));
    expect(await screen.findByLabelText("Markdown content")).toHaveValue("My own note\n\n# File text");
  });

  test.each(["images first", "text first"])("saves images and Markdown as one item when added %s", async (order) => {
    await openDraft("");
    vi.mocked(createImage).mockResolvedValue(buildImageFromAssetIds({ assetIds: ["asset"] }, { id: "combined", now: 1 }));
    const image = new File([new Uint8Array([137, 80, 78, 71])], "photo.png", { type: "image/png" });
    const text = new File(["# My text"], "note.md");
    if (order === "images first") {
      pickVideo(image);
      await screen.findByLabelText("1 image attached");
      pickVideo(text);
    } else {
      pickVideo(text);
      await screen.findByLabelText("Markdown content");
      pickVideo(image);
    }
    await screen.findByLabelText("1 image attached");
    const content = await screen.findByLabelText("Text beneath images");
    expect(content).toHaveValue("# My text");
    fireEvent.change(content, { target: { value: "# Edited caption" } });
    fireEvent.click(screen.getByRole("button", { name: /^Save$/ }));
    await waitFor(() => expect(createImage).toHaveBeenCalledWith(expect.objectContaining({ caption: "# Edited caption", captionFormat: "markdown", sourceUrl: undefined })));
    expect(createDocument).not.toHaveBeenCalled();
    expect(createNote).not.toHaveBeenCalled();
  });

  test("a text file keeps its exact bytes when unchanged, including BOM and line endings", async () => {
    await openDraft("");
    vi.mocked(createDocument).mockResolvedValue({ id: "doc" } as Awaited<ReturnType<typeof createDocument>>);
    const bytes = new TextEncoder().encode("\uFEFFLine one\r\nLine two\r\n");
    pickVideo(new File([bytes], "exact.txt"));
    expect(await screen.findByLabelText("Text content")).toHaveValue("Line one\nLine two\n");
    fireEvent.click(screen.getByRole("button", { name: /^Save$/ }));
    await waitFor(() => expect(createDocument).toHaveBeenCalledOnce());
    const saved = vi.mocked(createDocument).mock.calls[0][0];
    expect(saved.fileName).toBe("exact.txt");
    expect(Array.from(saved.bytes)).toEqual(Array.from(bytes));
  });

  test("canceling a mixed selection preserves the draft without creating any items", async () => {
    await openDraft("Keep this text");
    fireEvent.change(screen.getByLabelText("Choose files"), { target: { files: [
      new File([new Uint8Array([137, 80, 78, 71])], "photo.png", { type: "image/png" }),
      new File(["# Note"], "note.md"),
    ] } });
    const review = await screen.findByRole("region", { name: "Selected files" });
    expect(within(review).queryByRole("radio")).toBeNull();
    fireEvent.click(within(review).getByRole("button", { name: "Remove file photo.png" }));
    fireEvent.click(within(review).getByRole("button", { name: "Remove file note.md" }));
    expect(screen.getByLabelText("Link, note, or image")).toHaveValue("Keep this text");
    expect(screen.queryByLabelText("1 image attached")).toBeNull();
    expect(importFiles).not.toHaveBeenCalled();
    expect(createImage).not.toHaveBeenCalled();
    expect(createDocument).not.toHaveBeenCalled();
  });

  test("canceling during a file read prevents a late draft from appearing in the next drawer", async () => {
    await openDraft("");
    const pending = deferred<ArrayBuffer>();
    const file = new File(["Late text"], "late.txt");
    vi.spyOn(file, "arrayBuffer").mockReturnValue(pending.promise);
    pickVideo(file);
    expect(screen.getByRole("button", { name: /^Save$/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /^Cancel$/ }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Save to Keepall" })).toBeNull());
    await act(async () => pending.resolve(new TextEncoder().encode("Late text").buffer));
    fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
    expect(await screen.findByLabelText("Link, note, or image")).toHaveValue("");
    expect(screen.queryByLabelText("Text content")).toBeNull();
  });

  test("opens existing bulk import directly from the library entry action", async () => {
    render(<CaptureHost />);
    act(() => openBulkImportDialog());
    expect(await screen.findByRole("dialog", { name: "Bulk import" })).toBeVisible();
  });

  test("bulk images show preparation progress, then a locked gallery save until the write finishes", async () => {
    await openDraft("");
    fireEvent.click(screen.getByRole("button", { name: "Bulk import" }));
    const bulk = await screen.findByRole("dialog", { name: "Bulk import" });
    const bytes = deferred<ArrayBuffer>();
    const first = new File([new Uint8Array([1])], "one.png", { type: "image/png" });
    vi.spyOn(first, "arrayBuffer").mockReturnValue(bytes.promise);
    fireEvent.change(bulk.querySelector('input[data-bulk-files]')!, { target: { files: [first,
      new File([new Uint8Array([2])], "two.png", { type: "image/png" }),
    ] } });
    const preparing = await screen.findByRole("dialog", { name: "Importing files" });
    expect(preparing).toHaveTextContent("Preparing images");
    expect(preparing).toHaveTextContent("one.png");
    expect(within(preparing).getByRole("progressbar")).toHaveAttribute("value", "0");
    expect(document.querySelector('button[aria-label="Close drawer"]')).toBeDisabled();
    fireEvent.keyDown(preparing, { key: "Escape" });
    expect(preparing).toBeVisible();
    await act(async () => bytes.resolve(new Uint8Array([1]).buffer));
    await screen.findByLabelText("2 images attached");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Importing files" })).toBeNull());
    fireEvent.click(screen.getByRole("radio", { name: /One image item/ }));
    const write = deferred<Awaited<ReturnType<typeof createImage>>>();
    vi.mocked(createImage).mockReturnValue(write.promise);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const saving = await screen.findByRole("dialog", { name: "Importing files" });
    expect(saving).toHaveTextContent("Saving gallery");
    expect(saving).toHaveTextContent("2 images in this gallery");
    expect(within(saving).getByRole("progressbar")).not.toHaveAttribute("value");
    expect(within(saving).getByRole("button", { name: "Close" })).toBeDisabled();
    await act(async () => write.resolve(buildImageFromAssetIds({ assetIds: ["one", "two"] }, { id: "gallery", now: 1 })));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Importing files" })).toBeNull());
  });

  test("canceling image preparation preserves the draft and ignores a late read", async () => {
    await openDraft("Keep this draft");
    fireEvent.click(screen.getByRole("button", { name: "Bulk import" }));
    const bulk = await screen.findByRole("dialog", { name: "Bulk import" });
    const bytes = deferred<ArrayBuffer>();
    const image = new File([new Uint8Array([1])], "pending.png", { type: "image/png" });
    vi.spyOn(image, "arrayBuffer").mockReturnValue(bytes.promise);
    fireEvent.change(bulk.querySelector('input[data-bulk-files]')!, { target: { files: [image] } });
    const progress = await screen.findByRole("dialog", { name: "Importing files" });
    fireEvent.click(within(progress).getByRole("button", { name: "Cancel import" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Importing files" })).toBeNull());
    expect(screen.getByLabelText("Link, note, or image")).toHaveValue("Keep this draft");
    await act(async () => bytes.resolve(new Uint8Array([1]).buffer));
    expect(screen.queryByLabelText("1 image attached")).toBeNull();
    expect(createImage).not.toHaveBeenCalled();
  });

  test("canceling a gallery waits for rollback, keeps its draft and reports no saved items", async () => {
    await openDraft("");
    fireEvent.change(screen.getByLabelText("Choose files"), { target: { files: [
      new File([new Uint8Array([1])], "one.png", { type: "image/png" }),
      new File([new Uint8Array([2])], "two.png", { type: "image/png" }),
    ] } });
    await screen.findByLabelText("2 images attached");
    fireEvent.click(screen.getByRole("radio", { name: /One image item/ }));
    vi.mocked(createImage).mockImplementation(input => new Promise((_resolve, reject) => {
      input.signal!.addEventListener("abort", () => reject(input.signal!.reason), { once: true });
    }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const progress = await screen.findByRole("dialog", { name: "Importing files" });
    fireEvent.click(within(progress).getByRole("button", { name: "Cancel import" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Importing files" })).toBeNull());
    expect(screen.getByText("Gallery import canceled. No items were saved.")).toBeVisible();
    expect(screen.getByLabelText("2 images attached")).toBeVisible();
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
  });

  test("the unified picker detects multiple text files without changing an existing capture", async () => {
    await openDraft("Keep this draft");
    const fileInput = screen.getByLabelText("Choose files");
    fireEvent.change(fileInput, { target: { files: [new File(["# Plan"], "plan.MD", { type: "application/octet-stream" }), new File(["Text"], "note.txt")] } });
    const review = await screen.findByRole("region", { name: "Selected files" });
    expect(review).toHaveTextContent("Markdown note");
    expect(review).toHaveTextContent("Text note");
    fireEvent.click(screen.getByRole("button", { name: "Bulk import" }));
    const bulk = await screen.findByRole("dialog", { name: "Bulk import" });
    expect(within(bulk).getByRole("button", { name: "Done" })).toBeEnabled();
    fireEvent.click(within(bulk).getByRole("button", { name: "Done" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Bulk import" })).toBeNull());
    fireEvent.click(within(review).getByRole("button", { name: "Remove file plan.MD" }));
    fireEvent.click(within(review).getByRole("button", { name: "Remove file note.txt" }));
    expect(screen.getByLabelText("Link, note, or image")).toHaveValue("Keep this draft");
  });

  test("image preview survives Keep editing and is revoked once after confirmed discard", async () => {
    const revoke = vi.spyOn(URL, "revokeObjectURL").mockClear();
    const input = await openDraft("");
    const fileInput = input.closest("form")!.querySelector('input[type="file"]')!;
    fireEvent.change(fileInput, { target: { files: [new File([new Uint8Array([137, 80, 78, 71])], "draft.png", { type: "image/png" })] } });
    await screen.findByLabelText("1 image attached");
    const preview = screen.getByLabelText("1 image attached").querySelector("img")!.src;
    fireEvent.click(screen.getByRole("button", { name: "Close drawer" }));
    fireEvent.click(await screen.findByRole("button", { name: "Keep editing" }));
    await waitFor(() => expect(screen.getByLabelText("1 image attached")).toBeVisible());
    expect(revoke).not.toHaveBeenCalled();
    expect(screen.getByLabelText("1 image attached").querySelector("img")!.src).toBe(preview);
    fireEvent.keyDown(input, { key: "Escape" });
    fireEvent.click(await screen.findByRole("button", { name: "Discard changes" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Save to Keepall" })).toBeNull());
    expect(revoke).toHaveBeenCalledExactlyOnceWith(preview);
    revoke.mockRestore();
  });

  test("opens on Alt+K and ignores Ctrl+K", async () => {
    render(<CaptureHost />);

    fireEvent.keyDown(window, { key: "k", code: "KeyK", ctrlKey: true });
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
    expect(await screen.findByRole("dialog")).toBeVisible();
  });

  test("saves quick notes as plain and an opted-in note as Markdown", async () => {
    vi.mocked(createNote).mockResolvedValue(buildNote({ content: "# Card study" }, { id: "n1", now: 1 }));
    await openDraft("# Card study");
    const markdown = screen.getByRole("button", { name: "Markdown" });
    expect(markdown).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Plain text" })).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(markdown);
    expect(markdown).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    expect(screen.getByRole("heading", { name: "Card study" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Plain text" }));
    expect(screen.getByLabelText("Note preview")).toHaveTextContent("# Card study");
    expect(screen.getByRole("button", { name: "Preview" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(markdown);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(createNote).toHaveBeenCalledWith({
      content: "# Card study",
      format: "markdown",
    }));
  });

  test("blocks drawer dismissal while saving", async () => {
    vi.mocked(createNote).mockImplementation(
      () =>
        new Promise(() => {
          /* hang until unmount */
        }),
    );

    const input = await openDraft("hello from capture");
    fireEvent.submit(input.closest("form")!);

    expect(await screen.findByRole("button", { name: "Saving…" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Close drawer" })).toBeDisabled();

    fireEvent.keyDown(document, { key: "Escape", code: "Escape" });
    expect(screen.getByRole("dialog", { name: "Save to Keepall" })).toBeVisible();
  });

  test("a canceled video cannot replace a note in the next capture session", async () => {
    const preparation = deferred<Blob>();
    vi.mocked(prepareLocalVideo).mockReturnValue(preparation.promise);
    await openDraft("old draft");
    pickVideo(new File(["video A"], "A.mp4", { type: "video/mp4" }));

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
    const input = await screen.findByLabelText("Link, note, or image");
    fireEvent.change(input, { target: { value: "note B" } });
    await act(async () => {
      preparation.resolve(new Blob(["poster"]));
      await preparation.promise;
    });

    expect(screen.queryByPlaceholderText("Optional video title")).toBeNull();
    expect(screen.getByLabelText("Link, note, or image")).toHaveValue("note B");
    expect(screen.queryByText("Video: A.mp4")).toBeNull();
  });

  test("a current video preparation attaches its selected file", async () => {
    vi.mocked(prepareLocalVideo).mockResolvedValue(new Blob(["poster"]));
    await openDraft("video title");
    pickVideo(new File(["video"], "current.mp4", { type: "video/mp4" }));

    expect(await screen.findByText("Video: current.mp4")).toBeVisible();
    expect(screen.getByPlaceholderText("Optional video title")).toHaveValue("");
  });

  test("a canceled video rejection cannot show an error in the next session", async () => {
    const preparation = deferred<Blob>();
    vi.mocked(prepareLocalVideo).mockReturnValue(preparation.promise);
    await openDraft("old draft");
    pickVideo(new File(["video A"], "A.mp4", { type: "video/mp4" }));

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
    const input = await screen.findByLabelText("Link, note, or image");
    fireEvent.change(input, { target: { value: "note B" } });
    await act(async () => {
      preparation.reject(new Error("stale preparation failed"));
      await preparation.promise.catch(() => undefined);
    });

    expect(screen.getByLabelText("Link, note, or image")).toHaveValue("note B");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("an old video cleanup cannot clear a newer video's preparing state", async () => {
    const first = deferred<Blob>();
    const second = deferred<Blob>();
    vi.mocked(prepareLocalVideo)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    await openDraft("old draft");
    pickVideo(new File(["video A"], "A.mp4", { type: "video/mp4" }));

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
    await screen.findByLabelText("Link, note, or image");
    pickVideo(new File(["video C"], "C.mp4", { type: "video/mp4" }));
    await act(async () => {
      first.resolve(new Blob(["poster A"]));
      await first.promise;
    });

    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    expect(screen.queryByText("Video: A.mp4")).toBeNull();
    await act(async () => {
      second.resolve(new Blob(["poster C"]));
      await second.promise;
    });
    expect(await screen.findByText("Video: C.mp4")).toBeVisible();
  });

  test("settling a video preparation after unmount does not affect a fresh capture", async () => {
    const preparation = deferred<Blob>();
    vi.mocked(prepareLocalVideo).mockReturnValue(preparation.promise);
    const { unmount } = render(<CaptureHost />);
    fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
    await screen.findByLabelText("Link, note, or image");
    pickVideo(new File(["video A"], "A.mp4", { type: "video/mp4" }));
    unmount();

    const input = await openDraft("note B");
    await act(async () => {
      preparation.resolve(new Blob(["poster A"]));
      await preparation.promise;
    });

    expect(input).toHaveValue("note B");
    expect(screen.queryByText("Video: A.mp4")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
