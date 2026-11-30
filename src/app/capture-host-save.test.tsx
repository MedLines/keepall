import { deferred, pickVideo, openDraft, resetCaptureHostMocks } from "./capture-host-test-helpers";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { buildImageFromAssetIds } from "@/domain/image";
import { buildLink } from "@/domain/link";
import { buildNote } from "@/domain/note";
import { applyItemOrg } from "@/persistence/apply-item-org";
import { listCollections } from "@/persistence/collections";
import { createOrReuseImage, createOrReuseLink, createNote, createImage, findImageByAssetPayloads, findLinkByNormalizedUrl, listItems, replaceItemTagsByNames } from "@/persistence/items";
import { listTags } from "@/persistence/tags";
import { getLibraryPreferences } from "@/persistence/library-preferences";
import { importFiles } from "@/persistence/file-import";
import { CaptureHost } from "./capture-host";
import { enrichLinkPreview } from "./enrich-link-preview";
import { prepareLocalVideo } from "./prepare-local-video";

describe("CaptureHost", () => {
  beforeEach(() => {
    resetCaptureHostMocks();
  });

  test("ignores a second submit while a write is in flight", async () => {
    vi.mocked(createNote).mockImplementation(
      () =>
        new Promise((resolve) => {
          window.setTimeout(() => {
            resolve(
              buildNote({ content: "hello from capture" }, { id: "n1", now: 1 }),
            );
          }, 50);
        }),
    );

    const input = await openDraft("hello from capture");
    const form = input.closest("form")!;
    fireEvent.submit(form);
    fireEvent.submit(form);

    await waitFor(() => {
      expect(createNote).toHaveBeenCalledTimes(1);
    });
  });

  test("after saving a link, starts preview enrichment", async () => {
    const link = buildLink(
      { url: "https://example.com/article" },
      { id: "l1", now: 1 },
    );
    vi.mocked(createOrReuseLink).mockResolvedValue({ link, created: true });

    const input = await openDraft("https://example.com/article");
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(createOrReuseLink).toHaveBeenCalledWith({
        url: "https://example.com/article",
      });
    });
    expect(enrichLinkPreview).toHaveBeenCalledWith(
      "l1",
      "https://example.com/article",
    );
  });

  test("saves an optional Markdown personal note with a new link", async () => {
    const link = buildLink({ url: "https://example.com/article", noteContent: "## Useful", noteFormat: "markdown" }, { id: "l1", now: 1 });
    vi.mocked(createOrReuseLink).mockResolvedValue({ link, created: true });
    const input = await openDraft("https://example.com/article");
    expect(screen.getByLabelText("Your note (optional)")).toBeVisible();
    fireEvent.change(screen.getByLabelText("Your note (optional)"), { target: { value: "## Useful" } });
    fireEvent.click(screen.getByRole("button", { name: "Markdown" }));
    fireEvent.submit(input.closest("form")!);
    await waitFor(() => expect(createOrReuseLink).toHaveBeenCalledWith({
      url: "https://example.com/article", noteContent: "## Useful", noteFormat: "markdown",
    }));
  });

  test("keeps a link Markdown preview hidden until requested", async () => {
    await openDraft("https://example.com/article");
    fireEvent.change(screen.getByLabelText("Your note (optional)"), {
      target: { value: "## Useful" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Markdown" }));

    expect(screen.queryByLabelText("Personal note preview")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    expect(screen.getByRole("heading", { name: "Useful" })).toBeVisible();
    expect(screen.queryByLabelText("Your note (optional)")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(screen.queryByLabelText("Personal note preview")).toBeNull();
    expect(screen.getByLabelText("Your note (optional)")).toHaveValue("## Useful");
  });

  test("does not overwrite a different personal note on an existing link", async () => {
    vi.mocked(findLinkByNormalizedUrl).mockResolvedValue(buildLink({ url: "https://example.com/article", noteContent: "My existing note" }, { id: "l1", now: 1 }));
    const input = await openDraft("https://example.com/article");
    fireEvent.change(screen.getByLabelText("Your note (optional)"), { target: { value: "A different note" } });
    fireEvent.submit(input.closest("form")!);
    expect(await screen.findByText(/already has a personal note/)).toBeInTheDocument();
    expect(createOrReuseLink).not.toHaveBeenCalled();
  });

  test("reuses an existing link instead of creating a second card", async () => {
    const existing = buildLink(
      { url: "https://example.com/article" },
      { id: "l1", now: 1 },
    );
    vi.mocked(findLinkByNormalizedUrl).mockResolvedValue(existing);
    vi.mocked(createOrReuseLink).mockResolvedValue({
      link: existing,
      created: false,
    });

    const input = await openDraft("https://www.example.com/article/");
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(createOrReuseLink).toHaveBeenCalledTimes(1);
    });
    expect(enrichLinkPreview).not.toHaveBeenCalled();
    expect(await screen.findByText("Saved to your library.")).toBeInTheDocument();
  });

  test("reuses an existing image and asks when collection differs", async () => {
    const existing = {
      ...buildImageFromAssetIds(
        { assetIds: ["a1"] },
        { id: "img1", now: 1 },
      ),
      collectionIds: ["c-reading"],
    };
    vi.mocked(findImageByAssetPayloads).mockResolvedValue(existing);
    vi.mocked(listCollections).mockResolvedValue([
      {
        id: "c-reading",
        name: "Reading",
        createdAt: 1,
        pinnedItemIds: [],
      },
    ]);
    vi.mocked(createOrReuseImage).mockResolvedValue({
      image: existing,
      created: false,
    });

    render(<CaptureHost />);
    fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
    await waitFor(() =>
      expect(screen.getByLabelText("Link, note, or image")).not.toBeDisabled(),
    );

    const file = new File([new Uint8Array([1, 2, 3])], "shot.png", {
      type: "image/png",
    });
    const fileInput = screen.getByRole("dialog").querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [file] } });
    expect(await screen.findByLabelText("1 image attached")).toBeInTheDocument();

    fireEvent.change(
      await screen.findByPlaceholderText("Find or create a collection…"),
      { target: { value: "Work" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Create collection “Work”" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(
      await screen.findByRole("heading", { name: "Already saved" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: /Move to “Work”/ }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    await waitFor(() => {
      expect(createOrReuseImage).toHaveBeenCalledTimes(1);
      expect(applyItemOrg).toHaveBeenCalledWith("img1", {
        tagNames: [],
        collectionName: "Work",
      });
    });
  });

  test("asks keep or move in a separate modal when the collection differs", async () => {
    const existing = {
      ...buildLink(
        { url: "https://example.com/article" },
        { id: "l1", now: 1 },
      ),
      collectionIds: ["c-reading"],
    };
    vi.mocked(findLinkByNormalizedUrl).mockResolvedValue(existing);
    vi.mocked(listCollections).mockResolvedValue([
      {
        id: "c-reading",
        name: "Reading",
        createdAt: 1,
        pinnedItemIds: [],
      },
    ]);
    vi.mocked(createOrReuseLink).mockResolvedValue({
      link: existing,
      created: false,
    });

    const input = await openDraft("https://example.com/article");
    fireEvent.change(
      await screen.findByPlaceholderText("Find or create a collection…"),
      { target: { value: "Work" } },
    );
    fireEvent.keyDown(screen.getByPlaceholderText("Find or create a collection…"), {
      key: "Enter",
      code: "Enter",
    });
    fireEvent.submit(input.closest("form")!);

    expect(
      await screen.findByRole("heading", { name: "Already saved" }),
    ).toBeInTheDocument();
    expect(createOrReuseLink).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("radio", { name: /Move to “Work”/ }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    await waitFor(() => {
      expect(createOrReuseLink).toHaveBeenCalledTimes(1);
      expect(applyItemOrg).toHaveBeenCalledWith("l1", {
        tagNames: [],
        collectionName: "Work",
      });
    });
  });

  test("tag conflict offers keep, replace, and merge in the conflict modal", async () => {
    const existing = {
      ...buildLink(
        { url: "https://example.com/article" },
        { id: "l1", now: 1 },
      ),
      tagIds: ["t-old"],
    };
    vi.mocked(findLinkByNormalizedUrl).mockResolvedValue(existing);
    vi.mocked(listTags).mockResolvedValue([
      { id: "t-old", name: "old", createdAt: 1 },
    ]);
    vi.mocked(createOrReuseLink).mockResolvedValue({
      link: existing,
      created: false,
    });
    vi.mocked(replaceItemTagsByNames).mockResolvedValue(existing);

    const input = await openDraft("https://example.com/article");
    fireEvent.change(
      await screen.findByPlaceholderText("Find or create a tag…"),
      { target: { value: "new" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Create tag “new”" }));
    fireEvent.submit(input.closest("form")!);

    expect(
      await screen.findByRole("heading", { name: "Already saved" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Keep existing/ })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Use new only/ })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Merge both/ })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: /Use new only/ }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    await waitFor(() => {
      expect(replaceItemTagsByNames).toHaveBeenCalledWith("l1", ["new"]);
    });
  });

  test("paste while open picks up an image copied after the dialog opened", async () => {
    const pngBytes = new Uint8Array([137, 80, 78, 71]);
    const file = new File([pngBytes], "shot.png", { type: "image/png" });

    render(<CaptureHost />);
    fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
    await waitFor(() =>
      expect(screen.getByLabelText("Link, note, or image")).not.toBeDisabled(),
    );

    fireEvent.paste(screen.getByLabelText("Link, note, or image"), {
      clipboardData: { items: [{ type: file.type, getAsFile: () => file }] },
    });

    await waitFor(() => {
      const preview = screen.getByRole("dialog").querySelector("img");
      expect(preview).not.toBeNull();
      expect(preview).toHaveAttribute("src", expect.stringMatching(/^blob:/));
    });
  });

  test("second paste adds another image instead of replacing the first", async () => {
    const first = new File([new Uint8Array([1])], "one.png", {
      type: "image/png",
    });
    const second = new File([new Uint8Array([2])], "two.png", {
      type: "image/png",
    });

    render(<CaptureHost />);
    fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
    await waitFor(() =>
      expect(screen.getByLabelText("Link, note, or image")).not.toBeDisabled(),
    );

    fireEvent.paste(screen.getByLabelText("Link, note, or image"), {
      clipboardData: { items: [{ type: first.type, getAsFile: () => first }] },
    });
    expect(await screen.findByLabelText("1 image attached")).toBeInTheDocument();

    fireEvent.paste(screen.getByRole("dialog").querySelector("form")!, {
      clipboardData: { items: [{ type: second.type, getAsFile: () => second }] },
    });

    expect(await screen.findByLabelText("2 images attached")).toBeInTheDocument();
    expect(screen.getByRole("dialog").querySelectorAll("img")).toHaveLength(2);

    vi.mocked(createOrReuseImage).mockResolvedValue({
      image: buildImageFromAssetIds(
        { assetIds: ["a1", "a2"] },
        { id: "img1", now: 1 },
      ),
      created: true,
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(createOrReuseImage).toHaveBeenCalledWith({
        assets: [
          { bytes: expect.any(Uint8Array), mimeType: "image/png" },
          { bytes: expect.any(Uint8Array), mimeType: "image/png" },
        ],
        sourceUrl: undefined,
        caption: undefined,
      });
    });
  });

  test("reviews mixed media without saving or replacing the existing text draft", async () => {
    await openDraft("An unrelated note draft");
    const fileInput = screen.getByRole("dialog").querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;

    fireEvent.change(fileInput, {
      target: {
        files: [
          new File([new Uint8Array([1])], "valid.png", { type: "image/png" }),
          new File([new Uint8Array([2])], "A very long video title.mp4", { type: "video/mp4" }),
        ],
      },
    });

    const review = await screen.findByRole("region", { name: "Selected files" });
    expect(review).toHaveTextContent("valid.png");
    expect(review).toHaveTextContent("A very long video title.mp4");
    expect(screen.queryByLabelText(/images? attached/)).toBeNull();
    expect(importFiles).not.toHaveBeenCalled();
    expect(findImageByAssetPayloads).not.toHaveBeenCalled();
    expect(createOrReuseImage).not.toHaveBeenCalled();
    expect(createNote).not.toHaveBeenCalled();
    fireEvent.click(within(review).getByRole("button", { name: "Remove file valid.png" }));
    fireEvent.click(within(review).getByRole("button", { name: "Remove file A very long video title.mp4" }));
    expect(screen.getByLabelText("Link, note, or image")).toHaveValue("An unrelated note draft");

    fireEvent.change(fileInput, {
      target: {
        files: [new File([new Uint8Array([3])], "valid.png", { type: "image/png" })],
      },
    });
    expect(await screen.findByLabelText("1 image attached")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
  });

  test("choose images saves one gallery item with multiple assets", async () => {
    render(<CaptureHost />);
    fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
    await waitFor(() =>
      expect(screen.getByLabelText("Link, note, or image")).not.toBeDisabled(),
    );

    vi.mocked(createImage).mockResolvedValue(buildImageFromAssetIds(
        { assetIds: ["a1", "a2"] },
        { id: "img1", now: 1 },
      ));

    const fileInput = screen.getByRole("dialog").querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    fireEvent.change(fileInput, {
      target: {
        files: [
          new File([new Uint8Array([1])], "one.png", { type: "image/png" }),
          new File([new Uint8Array([2, 3])], "two.png", { type: "image/png" }),
        ],
      },
    });

    fireEvent.click(await screen.findByRole("radio", { name: /One image item/ }));
    expect(await screen.findByLabelText("2 images attached")).toBeInTheDocument();
    expect(screen.getByRole("dialog").querySelectorAll("img")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(createImage).toHaveBeenCalledWith({
        assets: [
          { bytes: expect.any(Uint8Array), mimeType: "image/png" },
          { bytes: expect.any(Uint8Array), mimeType: "image/png" },
        ],
        sourceUrl: undefined,
        caption: undefined,
        collectionName: undefined, tagNames: [],
        signal: expect.any(AbortSignal),
      });
    });
    expect(applyItemOrg).not.toHaveBeenCalled();
  });

  test("removing one attachment preserves and saves the other image", async () => {
    vi.spyOn(URL, "createObjectURL")
      .mockReturnValueOnce("blob:first-image")
      .mockReturnValueOnce("blob:second-image");
    const revoke = vi.spyOn(URL, "revokeObjectURL");
    await openDraft("Keep this caption");
    const fileInput = screen.getByRole("dialog").querySelector('input[type="file"]')!;
    fireEvent.change(fileInput, { target: { files: [
      new File([new Uint8Array([1])], "one.png", { type: "image/png" }),
      new File([new Uint8Array([2, 3])], "two.png", { type: "image/png" }),
    ] } });
    fireEvent.click(await screen.findByRole("radio", { name: /One image item/ }));
    await screen.findByLabelText("2 images attached");
    fireEvent.click(screen.getByRole("button", { name: "Remove image 1" }));
    const images = screen.getByLabelText("1 image attached");
    expect(images.querySelector("img")).toHaveAttribute("src", "blob:second-image");
    expect(revoke).toHaveBeenCalledWith("blob:first-image");
    expect(revoke).not.toHaveBeenCalledWith("blob:second-image");
    expect(screen.getByLabelText("Optional source URL or caption")).toHaveValue("Keep this caption");
    vi.mocked(createOrReuseImage).mockResolvedValue({
      image: buildImageFromAssetIds({ assetIds: ["a2"] }, { id: "img1", now: 1 }), created: true,
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(createOrReuseImage).toHaveBeenCalledWith({
      assets: [{ bytes: new Uint8Array([2, 3]), mimeType: "image/png" }],
      caption: "Keep this caption", sourceUrl: undefined,
    }));
    revoke.mockRestore();
    vi.mocked(URL.createObjectURL).mockRestore();
  });

  test("Remove all images sits below attachments and returns to the text draft", async () => {
    await openDraft("Keep this note");
    const fileInput = screen.getByRole("dialog").querySelector('input[type="file"]')!;
    fireEvent.change(fileInput, { target: { files: [
      new File([new Uint8Array([1])], "one.png", { type: "image/png" }),
    ] } });
    const images = await screen.findByLabelText("1 image attached");
    const removeAll = screen.getByRole("button", { name: "Remove all images" });
    expect(images.nextElementSibling).toBe(removeAll);
    fireEvent.click(removeAll);
    expect(screen.queryByLabelText(/images? attached/)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Link, note, or image")).toHaveValue("Keep this note");
    expect(screen.getByRole("button", { name: "Add files" })).toBeEnabled();
  });

  test("folder selection stays in the drawer with its collection, and removing it restores the draft", async () => {
    await openDraft("My unfinished note");
    fireEvent.click(screen.getByRole("button", { name: "Bulk import" }));
    const bulk = await screen.findByRole("dialog", { name: "Bulk import" });
    const file = new File([new Uint8Array([1])], "photo.png", { type: "image/png" });
    Object.defineProperty(file, "webkitRelativePath", { value: "Holiday/photo.png" });
    fireEvent.change(bulk.querySelector('input[webkitdirectory]')!, { target: { files: [file] } });
    await screen.findByLabelText("1 image attached");
    await waitFor(() => expect(screen.getAllByRole("dialog")).toHaveLength(1));
    expect(screen.getByRole("button", { name: "Holiday" })).toHaveAttribute("aria-pressed", "true");
    expect(importFiles).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Remove all images" }));
    expect(screen.getByLabelText("Link, note, or image")).toHaveValue("My unfinished note");
  });

  test("bookmark file import opens from Bulk import and cancel preserves the draft", async () => {
    await openDraft("Unfinished note");
    const drawer = screen.getByRole("dialog", { name: "Save to Keepall" });
    fireEvent.click(screen.getByRole("button", { name: "Bulk import" }));
    const bulk = await screen.findByRole("dialog", { name: "Bulk import" });
    expect(within(bulk).getByRole("button", { name: "Import browser bookmarks" })).toBeEnabled();
    const file = new File(["<DL></DL>"], "bookmarks.html", { type: "text/html" });
    Object.defineProperty(file, "text", { value: async () => "<DL></DL>" });
    fireEvent.change(bulk.querySelector('input[accept*="text/html"]')!, { target: { files: [file] } });
    const review = await screen.findByRole("dialog", { name: "Import browser bookmarks" });
    expect(within(review).getByRole("radio", { name: /Browser folder → Unsorted only/ })).toBeChecked();
    fireEvent.click(within(review).getByRole("button", { name: "Cancel" }));
    fireEvent.click(await screen.findByRole("button", { name: "Done" }));
    await waitFor(() => expect(within(drawer).getByRole("button", { name: "Save" })).toBeEnabled());
    expect(screen.getByLabelText("Link, note, or image")).toHaveValue("Unfinished note");
  });

  test("folder import locks the drawer during writes and restores an existing draft afterward", async () => {
    const pending = deferred<Awaited<ReturnType<typeof importFiles>>>();
    vi.mocked(importFiles).mockImplementation((_files, options) => {
      options?.onProgress?.(1, { fileName: "photo.png", status: "saved", itemId: "photo" });
      options?.onProgress?.(2, { fileName: "readme.txt", status: "saved", itemId: "note" });
      return pending.promise;
    });
    await openDraft("Unfinished note");
    fireEvent.change(screen.getByPlaceholderText("Collection name"), { target: { value: "My photos" } });
    const drawer = screen.getByRole("dialog", { name: "Save to Keepall" });
    fireEvent.click(screen.getByRole("button", { name: "Bulk import" }));
    const bulk = await screen.findByRole("dialog", { name: "Bulk import" });
    fireEvent.change(bulk.querySelector('input[webkitdirectory]')!, { target: { files: [
      new File([new Uint8Array([1])], "photo.png", { type: "image/png" }),
      new File(["text"], "readme.txt", { type: "text/plain" }),
    ] } });
    await screen.findByRole("region", { name: "Selected files" });
    await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const progress = await screen.findByRole("dialog", { name: "Importing files" });
    expect(within(progress).getByRole("progressbar")).toHaveAttribute("value", "2");
    expect(within(progress).getByRole("progressbar")).toHaveAttribute("max", "2");
    expect(progress).toHaveTextContent("2 saved");
    expect(progress).toHaveTextContent("0 failed");
    expect(progress).toHaveTextContent("readme.txt");
    expect(within(progress).getByRole("button", { name: "Close" })).toBeDisabled();
    expect(within(drawer).getByRole("button", { name: "Saving…", hidden: true })).toBeDisabled();
    expect(within(drawer).getByRole("button", { name: "Done", hidden: true })).toBeDisabled();
    expect(drawer.querySelector('button[aria-label="Close drawer"]')).toBeDisabled();
    fireEvent.keyDown(drawer, { key: "Escape" });
    expect(drawer).toBeVisible();
    expect(importFiles).toHaveBeenCalledWith(expect.any(Array), expect.objectContaining({ collectionName: "My photos" }));
    await act(async () => pending.resolve({ results: [
      { fileName: "photo.png", status: "saved", itemId: "photo" },
      { fileName: "readme.txt", status: "saved", itemId: "note" },
    ] }));
    expect(await screen.findByText("2 files saved. Your draft is still here.")).toBeVisible();
    expect(screen.getByLabelText("Link, note, or image")).toHaveValue("Unfinished note");
    await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toBeEnabled());
  });

  test("opts an image caption into Markdown during capture", async () => {
    render(<CaptureHost />);
    fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
    const input = await screen.findByLabelText("Link, note, or image");
    await waitFor(() => expect(input).not.toBeDisabled());
    fireEvent.change(input, { target: { value: "## Color study" } });
    const fileInput = screen.getByRole("dialog").querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [new File([new Uint8Array([1])], "study.png", { type: "image/png" })] } });
    await screen.findByLabelText("1 image attached");
    const markdown = screen.getByRole("button", { name: "Markdown" });
    expect(markdown).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(markdown);
    expect(markdown).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByLabelText("Image note preview")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    expect(screen.getByLabelText("Image note preview")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(screen.queryByLabelText("Image note preview")).toBeNull();
    vi.mocked(createOrReuseImage).mockResolvedValue({
      image: buildImageFromAssetIds({ assetIds: ["a1"], caption: "## Color study", captionFormat: "markdown" }, { id: "img1", now: 1 }),
      created: true,
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(createOrReuseImage).toHaveBeenCalledWith({
      assets: [{ bytes: expect.any(Uint8Array), mimeType: "image/png" }],
      sourceUrl: undefined,
      caption: "## Color study",
      captionFormat: "markdown",
    }));
  });

  test("save applies draft tags and collection after the item exists", async () => {
    const link = buildLink(
      { url: "https://example.com/article" },
      { id: "l1", now: 1 },
    );
    vi.mocked(createOrReuseLink).mockResolvedValue({ link, created: true });

    const input = await openDraft("https://example.com/article");
    fireEvent.change(screen.getByPlaceholderText("Tag name"), {
      target: { value: "work" },
    });
    fireEvent.keyDown(screen.getByPlaceholderText("Tag name"), {
      key: "Enter",
      code: "Enter",
    });
    fireEvent.change(screen.getByPlaceholderText("Collection name"), {
      target: { value: "Reading" },
    });
    fireEvent.keyDown(screen.getByPlaceholderText("Collection name"), {
      key: "Enter",
      code: "Enter",
    });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(createOrReuseLink).toHaveBeenCalledTimes(1);
      expect(applyItemOrg).toHaveBeenCalledWith("l1", {
        tagNames: ["work"],
        collectionName: null,
      });
      expect(applyItemOrg).toHaveBeenCalledWith("l1", {
        tagNames: [],
        collectionName: "Reading",
      });
    });
  });

  test("chip picks assign existing tag and collection without typing", async () => {
    vi.mocked(listTags).mockResolvedValue([
      { id: "t1", name: "work", createdAt: 1 },
      { id: "t2", name: "colors", createdAt: 1 },
    ]);
    vi.mocked(listCollections).mockResolvedValue([
      {
        id: "c1",
        name: "Reading",
        createdAt: 1,
        pinnedItemIds: [],
      },
    ]);

    const link = buildLink(
      { url: "https://example.com/article" },
      { id: "l1", now: 1 },
    );
    vi.mocked(createOrReuseLink).mockResolvedValue({ link, created: true });

    const input = await openDraft("https://example.com/article");
    fireEvent.click(await screen.findByRole("button", { name: "colors" }));
    fireEvent.click(screen.getByRole("button", { name: "Reading" }));
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(applyItemOrg).toHaveBeenCalledWith("l1", {
        tagNames: ["colors"],
        collectionName: null,
      });
      expect(applyItemOrg).toHaveBeenCalledWith("l1", {
        tagNames: [],
        collectionName: "Reading",
      });
    });
  });

  test("shows six ranked organization choices while idle", async () => {
    vi.mocked(listTags).mockResolvedValue(
      Array.from({ length: 8 }, (_, index) => ({
        id: `t${index + 1}`,
        name: `Tag ${index + 1}`,
        createdAt: index + 1,
      })),
    );
    vi.mocked(listCollections).mockResolvedValue(
      Array.from({ length: 8 }, (_, index) => ({
        id: `c${index + 1}`,
        name: `Collection ${index + 1}`,
        createdAt: index + 1,
        pinnedItemIds: [],
      })),
    );
    vi.mocked(listItems).mockResolvedValue([
      {
        ...buildNote({ content: "First popular item" }, { id: "n1", now: 10 }),
        tagIds: ["t8"],
        collectionIds: ["c8"],
      },
      {
        ...buildNote({ content: "Second popular item" }, { id: "n2", now: 20 }),
        tagIds: ["t8"],
        collectionIds: ["c8"],
      },
      {
        ...buildNote({ content: "Recent item" }, { id: "n3", now: 100 }),
        tagIds: ["t7"],
        collectionIds: ["c7"],
      },
    ]);

    await openDraft("A compact capture drawer");

    const collections = await screen.findByRole("list", {
      name: "Collections",
    });
    await waitFor(() => expect(within(collections).getAllByRole("button")).toHaveLength(7));
    expect(within(collections).getByRole("button", { name: "Collection 8" })).toBeVisible();
    expect(within(collections).queryByRole("button", { name: "Collection 6" })).toBeNull();

    const tags = screen.getByRole("list", { name: "Existing tags" });
    expect(within(tags).getAllByRole("button")).toHaveLength(6);
    expect(within(tags).getByRole("button", { name: "Tag 8" })).toBeVisible();
    expect(within(tags).queryByRole("button", { name: "Tag 6" })).toBeNull();
    expect(screen.getByRole("button", { name: "Browse all collections" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Browse all tags" })).toBeVisible();

    fireEvent.change(
      screen.getByRole("textbox", { name: "Collection" }),
      { target: { value: "Collection 6" } },
    );
    expect(
      within(collections).getByRole("button", { name: "Collection 6" }),
    ).toBeVisible();
  });

  test("shows pinned collections before automatically ranked collections", async () => {
    vi.mocked(listCollections).mockResolvedValue([
      { id: "popular", name: "Popular", createdAt: 1, pinnedItemIds: [] },
      { id: "pinned", name: "Pinned", createdAt: 2, pinnedItemIds: [] },
    ]);
    vi.mocked(listItems).mockResolvedValue([
      {
        ...buildNote({ content: "Popular item" }, { id: "n1", now: 100 }),
        collectionIds: ["popular"],
      },
    ]);
    vi.mocked(getLibraryPreferences).mockResolvedValue({
      id: "library",
      pinnedCollectionIds: ["pinned"],
    });

    await openDraft("Pinned capture choice");

    const buttons = within(
      await screen.findByRole("list", { name: "Collections" }),
    ).getAllByRole("button");
    await waitFor(() => {
      expect(within(screen.getByRole("list", { name: "Collections" })).getAllByRole("button").map((button) => button.textContent)).toEqual([
        "Unsorted",
        "Pinned",
        "Popular",
      ]);
    });
  });

  test("browse all can select an organization outside the compact choices", async () => {
    vi.mocked(listCollections).mockResolvedValue(
      Array.from({ length: 8 }, (_, index) => ({
        id: `c${index + 1}`,
        name: `Collection ${index + 1}`,
        createdAt: index + 1,
        pinnedItemIds: [],
      })),
    );

    await openDraft("Pick a less common collection");
    fireEvent.click(
      await screen.findByRole("button", { name: "Browse all collections" }),
    );

    const chooser = screen.getByRole("dialog", {
      name: "Choose a collection",
    });
    fireEvent.change(
      within(chooser).getByRole("searchbox", { name: "Search collections" }),
      { target: { value: "Collection 8" } },
    );
    fireEvent.click(
      within(chooser).getByRole("button", { name: "Collection 8" }),
    );

    expect(
      screen.queryByRole("dialog", { name: "Choose a collection" }),
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: "Collection 8" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  test("if filing fails, retry does not create a second item", async () => {
    const link = buildLink(
      { url: "https://example.com/article" },
      { id: "l1", now: 1 },
    );
    vi.mocked(createOrReuseLink).mockResolvedValue({ link, created: true });
    vi.mocked(applyItemOrg)
      .mockRejectedValueOnce(new Error("quota"))
      .mockResolvedValueOnce(undefined);

    const input = await openDraft("https://example.com/article");
    fireEvent.change(screen.getByPlaceholderText("Tag name"), {
      target: { value: "work" },
    });
    fireEvent.submit(input.closest("form")!);

    expect(
      await screen.findByText(
        "Saved, but couldn't add tags or collection. Try again.",
      ),
    ).toBeInTheDocument();
    expect(createOrReuseLink).toHaveBeenCalledTimes(1);
    expect(applyItemOrg).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(applyItemOrg).toHaveBeenCalledTimes(2);
    });
    expect(createOrReuseLink).toHaveBeenCalledTimes(1);
    expect(applyItemOrg).toHaveBeenNthCalledWith(2, "l1", {
      tagNames: ["work"],
      collectionName: null,
    });
  });

  test("a rejected image selection does not leave an invisible layout choice blocking the note draft", async () => {
    await openDraft("Keep this note");
    const oversized = new File([new Uint8Array([1])], "large.png", { type: "image/png" });
    Object.defineProperty(oversized, "size", { value: 21 * 1024 * 1024 });
    fireEvent.change(screen.getByLabelText("Choose files"), { target: { files: [oversized, new File([new Uint8Array([2])], "small.png", { type: "image/png" })] } });
    await screen.findByRole("alert");
    expect(screen.queryByRole("radio")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.getByLabelText("Link, note, or image")).toHaveValue("Keep this note");
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
  });

  test("keeps thumbnails, image layout, searchable organization and Add files together in the drawer", async () => {
    vi.mocked(listCollections).mockResolvedValue([{ id: "reading", name: "Reading", createdAt: 1, pinnedItemIds: [] }]);
    vi.mocked(listTags).mockResolvedValue([{ id: "reference", name: "Reference", createdAt: 1 }]);
    render(<CaptureHost />);
    fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
    const input = await screen.findByLabelText("Link, note, or image");
    await waitFor(() => expect(input).not.toBeDisabled());
    fireEvent.change(screen.getByLabelText("Choose files"), { target: { files: [
      new File([new Uint8Array([1])], "one.png", { type: "image/png" }),
      new File([new Uint8Array([2])], "two.png", { type: "image/png" }),
    ] } });
    await screen.findByLabelText("2 images attached");
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    const separate = screen.getByRole("radio", { name: /Separate image items/ });
    fireEvent.click(separate);
    expect(separate).toBeChecked();
    expect(importFiles).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Add files" })).toBeEnabled();
    const collection = screen.getByRole("textbox", { name: "Collection" });
    fireEvent.change(collection, { target: { value: "Read" } });
    fireEvent.click(await screen.findByRole("button", { name: "Reading" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Tags" }), { target: { value: "Ref" } });
    fireEvent.click(await screen.findByRole("button", { name: "Reference" }));
    fireEvent.click(screen.getByRole("radio", { name: /One image item/ }));
    expect(await screen.findByRole("textbox", { name: "Optional source URL or caption" })).toBeEnabled();
    expect(screen.queryByRole("radio", { name: /Separate image items/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Change image layout" }));
    expect(screen.getByRole("radio", { name: /Separate image items/ })).toBeVisible();
    expect(screen.getByRole("button", { name: "Remove tag Reference" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Add files" })).toBeEnabled();
    vi.mocked(createImage).mockResolvedValue(buildImageFromAssetIds({ assetIds: ["one", "two"] }, { id: "gallery", now: 1 }));
    fireEvent.click(screen.getByRole("radio", { name: /One image item/ }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(createImage).toHaveBeenCalledWith(expect.objectContaining({ collectionName: "Reading", tagNames: ["Reference"] })));
  });
  test("separate files apply drawer organization and retry only failures without reimporting successes", async () => {
    await openDraft("");
    const files = [new File(["First"], "first.md"), new File(["Second"], "second.txt")];
    pickVideo(files[0]);
    await screen.findByLabelText("Markdown content");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.keyDown(window, { key: "k", code: "KeyK", altKey: true });
    await waitFor(() => expect(screen.getByLabelText("Choose files")).toBeEnabled());
    fireEvent.change(screen.getByLabelText("Choose files"), { target: { files } });
    await screen.findByRole("region", { name: "Selected files" });
    fireEvent.change(screen.getByRole("textbox", { name: "Tags" }), { target: { value: "Reference" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Collection" }), { target: { value: "Reading" } });
    vi.mocked(importFiles).mockResolvedValueOnce({ results: [
      { fileName: "first.md", status: "saved", itemId: "first" },
      { fileName: "second.txt", status: "failed", failure: { reason: "storage-full" } },
    ] });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Browser storage is full. Free some space, then retry this file.")).toBeVisible();
    await waitFor(() => expect(screen.getByRole("button", { name: "Retry failed files" })).toBeEnabled());
    expect(importFiles).toHaveBeenCalledWith(files, expect.objectContaining({ collectionName: "Reading", tagNames: ["Reference"] }));
    expect(screen.getByRole("textbox", { name: "Collection" })).toBeDisabled();
    vi.mocked(importFiles).mockResolvedValueOnce({ results: [{ fileName: "second.txt", status: "saved", itemId: "second" }] });
    fireEvent.click(screen.getByRole("button", { name: "Retry failed files" }));
    await waitFor(() => expect(importFiles).toHaveBeenCalledTimes(2));
    expect(vi.mocked(importFiles).mock.calls[1][0]).toEqual([files[1]]);
  });


test("extension bulk import intent opens after mount, strips only its hash and consumes once", async () => {
  const nonce = crypto.randomUUID();
  window.history.replaceState({ keep: true }, "", `/?q=keep#keepall-bulk-import=${nonce}`);
  render(<CaptureHost />);
  const bulk = await screen.findByRole("dialog", { name: "Bulk import" });
  expect(bulk).toBeVisible();
  expect(window.location.search).toBe("?q=keep"); expect(window.location.hash).toBe("");
  expect(window.history.state).toEqual({ keep: true });
  fireEvent.click(within(bulk).getByRole("button", { name: "Done" }));
  fireEvent(window, new HashChangeEvent("hashchange"));
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Bulk import" })).toBeNull());
  window.history.replaceState(null, "", `/?q=keep#keepall-bulk-import=${nonce}`);
  fireEvent(window, new HashChangeEvent("hashchange"));
  expect(screen.queryByRole("dialog", { name: "Bulk import" })).toBeNull();
  window.history.replaceState(null, "", "/");
});

test("extension bulk intent handles hashchange and preserves ordinary or malformed hashes", async () => {
  window.history.replaceState(null, "", "/#ordinary");
  render(<CaptureHost />);
  expect(window.location.hash).toBe("#ordinary");
  expect(screen.queryByRole("dialog", { name: "Bulk import" })).toBeNull();
  window.history.replaceState(null, "", "/#keepall-bulk-import=not-a-nonce");
  fireEvent(window, new HashChangeEvent("hashchange"));
  expect(window.location.hash).toBe("#keepall-bulk-import=not-a-nonce");
  window.history.replaceState(null, "", `/#keepall-bulk-import=${crypto.randomUUID()}`);
  fireEvent(window, new HashChangeEvent("hashchange"));
  expect(await screen.findByRole("dialog", { name: "Bulk import" })).toBeVisible();
  expect(window.location.hash).toBe("");
});

  test("extension bulk intent waits until pending file preparation unlocks", async () => {
    await openDraft("");
    const preparation = deferred<Blob>();
    vi.mocked(prepareLocalVideo).mockReturnValue(preparation.promise);
    pickVideo(new File(["video"], "clip.mp4", { type: "video/mp4" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Bulk import" })).toBeDisabled());
    const hash = `#keepall-bulk-import=${crypto.randomUUID()}`;
    window.history.replaceState(null, "", `/${hash}`);
    fireEvent(window, new HashChangeEvent("hashchange"));
    expect(window.location.hash).toBe(hash);
    expect(screen.queryByRole("dialog", { name: "Bulk import" })).toBeNull();
    await act(async () => preparation.resolve(new Blob(["poster"])));
    expect(await screen.findByRole("dialog", { name: "Bulk import" })).toBeVisible();
    expect(window.location.hash).toBe("");
  });
});
