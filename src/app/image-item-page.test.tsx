import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { buildImageFromAssetIds } from "@/domain/image";
import {
  appendImageAssetsToItem,
  clearCollectionOnItem, assignCollectionToItem,
  assignTagToItem,
  deleteItem,
  getItem,
  removeImageAssetAtIndex,
  replaceImageAssetAtIndex,
  unassignTagFromItem,
  updateImage,
} from "@/persistence/items";
import { createTag, listTags } from "@/persistence/tags";
import { createCollection, listCollections } from "@/persistence/collections";
import { ImageItemPage } from "./image-item-page";
import { ITEMS_CHANGED_EVENT } from "./items-events";

const { routerPush } = vi.hoisted(() => ({ routerPush: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPush }), usePathname: () => "/items/one",
}));

vi.mock("@/persistence/items", () => ({
  clearCollectionOnItem: vi.fn(), getItem: vi.fn(),
  appendImageAssetsToItem: vi.fn(),
  replaceImageAssetAtIndex: vi.fn(),
  removeImageAssetAtIndex: vi.fn(),
  updateImage: vi.fn(),
  deleteItem: vi.fn(),
  assignTagToItem: vi.fn(),
  unassignTagFromItem: vi.fn(),
  assignCollectionToItem: vi.fn(),
}));

vi.mock("@/persistence/tags", () => ({
  createTag: vi.fn(),
  listTags: vi.fn(),
}));

vi.mock("@/persistence/collections", () => ({
  createCollection: vi.fn(),
  listCollections: vi.fn(),
}));

vi.mock("./library-item-media", () => ({
  LibraryItemMedia: ({ assetId, variant }: { assetId?: string | null; variant?: string }) => (
    <div data-testid="rendered-asset" data-variant={variant}>{assetId}</div>
  ),
}));

describe("ImageItemPage", () => {
  beforeEach(() => {
    vi.mocked(getItem).mockReset();
    vi.mocked(appendImageAssetsToItem).mockReset();
    vi.mocked(replaceImageAssetAtIndex).mockReset();
    vi.mocked(removeImageAssetAtIndex).mockReset();
    vi.mocked(updateImage).mockReset();
    vi.mocked(deleteItem).mockReset();
    vi.mocked(assignTagToItem).mockReset();
    vi.mocked(unassignTagFromItem).mockReset();
    vi.mocked(assignCollectionToItem).mockReset();
    vi.mocked(createTag).mockReset();
    vi.mocked(createCollection).mockReset();
    vi.mocked(listTags).mockReset();
    vi.mocked(listCollections).mockReset();
    routerPush.mockReset();
    vi.mocked(listTags).mockResolvedValue([
      { id: "tag-1", name: "Checkout", createdAt: 1 },
    ]);
    vi.mocked(listCollections).mockResolvedValue([
      { id: "collection-1", name: "Design inspiration", createdAt: 1, pinnedItemIds: [] },
    ]);
  });

  test("renders the library handoff while IndexedDB revalidation is pending", () => {
    const item = buildImageFromAssetIds({ assetIds: ["asset-handoff"] }, { id: "image-handoff", now: 1 });
    vi.mocked(getItem).mockReturnValue(new Promise(() => {}));
    render(<ImageItemPage itemId={item.id} returnHref="/" initialSnapshot={{ item, tags: [], collections: [], animate: true }} />);
    expect(screen.queryByText(/Loading (item|image|note)/)).not.toBeInTheDocument();
    expect(screen.getByTestId("rendered-asset")).toHaveTextContent("asset-handoff");
  });

  test("scroll view keeps gallery order and opens the chosen image in the focused viewer", async () => {
    const item = buildImageFromAssetIds({ assetIds: ["asset-1", "asset-2", "asset-3"] }, { id: "image-1", now: 1 });
    vi.mocked(getItem).mockResolvedValue(item);
    render(<ImageItemPage itemId="image-1" returnHref="/" />);
    fireEvent.click(await screen.findByRole("button", { name: "Scroll view" }));
    const gallery = screen.getByRole("list", { name: "Images in scroll view" });
    expect(within(gallery).getAllByRole("button", { name: /View image .* full screen/ }).map(button => button.getAttribute("aria-label"))).toEqual([
      "View image 1 full screen", "View image 2 full screen", "View image 3 full screen",
    ]);
    fireEvent.click(within(gallery).getByRole("button", { name: "View image 2 full screen" }));
    const viewer = await screen.findByRole("dialog", { name: "Focused image viewer" });
    expect(within(viewer).getByTestId("rendered-asset")).toHaveTextContent("asset-2");
    fireEvent.click(within(viewer).getByRole("button", { name: "Close full-screen image" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Slides view" }));
    expect(screen.getByRole("button", { name: "Show image 2" })).toHaveAttribute("aria-current", "true");
  });

  test("keeps each image's analysis commands in its menu and results below the image before notes", async () => {
    const item = { ...buildImageFromAssetIds({ assetIds: ["asset-1", "asset-2"], caption: "My image notes" }, { id: "image-1", now: 1 }),
      analysis: [{ assetId: "asset-1", palette: ["#FF0000"], ocr: { text: "Invoice 4823", confidence: 93, language: "eng" as const, extractedAt: 1 } }] };
    vi.mocked(getItem).mockResolvedValue(item);
    render(<ImageItemPage itemId="image-1" returnHref="/" />);
    const results = await screen.findByRole("region", { name: "Image 1 tools" });
    const details = screen.getByRole("complementary", { name: "Image details" });
    expect(details).not.toContainElement(results);
    expect(screen.getByRole("region", { name: "Image gallery" })).toContainElement(results);
    expect(results.compareDocumentPosition(screen.getByRole("article", { name: "Notes" })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(results).queryByRole("button", { name: /Extract palette|Refresh palette|Read text/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Current image actions" }));
    expect(await screen.findByRole("menuitem", { name: "Refresh palette" })).toBeVisible();
    expect(screen.getByRole("menuitem", { name: "Read text again" })).toBeVisible();
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Scroll view" }));
    const gallery = screen.getByRole("list", { name: "Images in scroll view" });
    expect(within(gallery).getByRole("button", { name: "Image 1 actions" })).toBeVisible();
    fireEvent.click(within(gallery).getByRole("button", { name: "Image 2 actions" }));
    expect(await screen.findByRole("menuitem", { name: "Extract palette" })).toBeVisible();
    expect(screen.getByRole("menuitem", { name: "Read text" })).toBeVisible();
    expect(within(gallery).getByRole("region", { name: "Extracted text from image 1" })).toHaveTextContent("Invoice 4823");
    expect(within(gallery).queryByRole("region", { name: "Extracted text from image 2" })).toBeNull();
  });

  test("scroll view does not hijack horizontal arrow keys and can return to slide navigation", async () => {
    vi.mocked(getItem).mockResolvedValue(buildImageFromAssetIds({ assetIds: ["asset-1", "asset-2"] }, { id: "image-1", now: 1 }));
    render(<ImageItemPage itemId="image-1" returnHref="/" />);
    fireEvent.click(await screen.findByRole("button", { name: "Scroll view" }));
    const event = new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true });
    document.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Slides view" }));
    expect(screen.getByRole("button", { name: "Show image 1" })).toHaveAttribute("aria-current", "true");
    fireEvent.keyDown(document, { key: "ArrowRight" });
    expect(screen.getByRole("button", { name: "Show image 2" })).toHaveAttribute("aria-current", "true");
  });

  test("adds gallery images from the item page without returning to the old overlay", async () => {
    const one = buildImageFromAssetIds(
      { assetIds: ["asset-1"] },
      { id: "image-1", now: 1 },
    );
    const three = { ...one, assetIds: ["asset-1", "asset-2", "asset-3"] };
    vi.mocked(getItem).mockResolvedValue(one);
    vi.mocked(appendImageAssetsToItem)
      .mockImplementationOnce(async () => {
        vi.mocked(getItem).mockResolvedValue(three);
        return three;
      });

    const changed = vi.fn();
    window.addEventListener(ITEMS_CHANGED_EVENT, changed);
    render(<ImageItemPage itemId="image-1" returnHref="/" />);
    await screen.findByRole("button", { name: "View image full screen" });

    fireEvent.change(screen.getByLabelText("Choose images to add"), {
      target: {
        files: [
          new File([new Uint8Array([1, 2])], "two.png", { type: "image/png" }),
          new File([new Uint8Array([3, 4])], "three.png", { type: "image/png" }),
        ],
      },
    });

    await waitFor(() => {
      expect(appendImageAssetsToItem).toHaveBeenCalledTimes(1);
      expect(vi.mocked(appendImageAssetsToItem).mock.calls[0]?.[1].map(upload => Array.from(upload.bytes))).toEqual([[1, 2], [3, 4]]);
      expect(screen.getByRole("button", { name: "Show image 3" })).toHaveAttribute(
        "aria-current",
        "true",
      );
    });
    expect(changed).toHaveBeenCalledTimes(1);
    window.removeEventListener(ITEMS_CHANGED_EVENT, changed);
  });

  test("an invalid later file leaves the original gallery visible and emits no change event", async () => {
    const original = buildImageFromAssetIds({ assetIds: ["asset-1"] }, { id: "image-1", now: 1 });
    vi.mocked(getItem).mockResolvedValue(original);
    const changed = vi.fn();
    window.addEventListener(ITEMS_CHANGED_EVENT, changed);
    try {
      render(<ImageItemPage itemId="image-1" returnHref="/" />);
      fireEvent.change(await screen.findByLabelText("Choose images to add"), {
        target: { files: [
          new File([new Uint8Array([2])], "valid.png", { type: "image/png" }),
          new File(["bad"], "invalid.txt", { type: "text/plain" }),
        ] },
      });
      expect(await screen.findByRole("alert")).toHaveTextContent("No images were added.");
      expect(screen.getByRole("button", { name: "View image full screen" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Show image 2" })).not.toBeInTheDocument();
      expect(appendImageAssetsToItem).not.toHaveBeenCalled();
      expect(changed).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener(ITEMS_CHANGED_EVENT, changed);
    }
  });

  test("shows one saved image as a page and opens a separate focused viewer", async () => {
    vi.mocked(getItem).mockResolvedValue(
      buildImageFromAssetIds(
        {
          assetIds: ["asset-1", "asset-2"],
          title: "Checkout references",
          caption: "Compare the empty and populated states.",
          sourceUrl: "https://example.com/checkout",
        },
        { id: "image-1", now: 1 },
      ),
    );

    render(<ImageItemPage itemId="image-1" returnHref="/?collection=design" />);

    expect(await screen.findByRole("heading", { name: "Checkout references" })).toBeInTheDocument();
    const notes = screen.getByRole("article", { name: "Notes" });
    expect(notes).toHaveTextContent("Compare the empty and populated states.");
    expect(
      within(screen.getByRole("complementary", { name: "Image details" })).queryByText(
        "Compare the empty and populated states.",
      ),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to library" })).toHaveAttribute(
      "href",
      "/?collection=design",
    );
    const toolbar = screen.getByRole("banner");
    expect(within(screen.getByRole("group", { name: "Image actions" })).getByRole("button", { name: "Add images" })).toBeEnabled();
    const details = screen.getByRole("complementary", { name: "Image details" });
    expect(within(details).getByRole("button", { name: "Organize" })).toBeEnabled();
    expect(within(details).getByRole("button", { name: "Move item to Trash" })).toBeEnabled();
    expect(within(toolbar).getByRole("link", { name: "Source link" })).toHaveAttribute("href", "https://example.com/checkout");
    expect(within(screen.getByRole("complementary", { name: "Image details" })).queryByRole("link", { name: "Source link" })).not.toBeInTheDocument();
    expect(screen.queryByText("Saved image")).not.toBeInTheDocument();
    expect(within(details).getByRole("button", { name: "Edit details" })).toBeEnabled();
    expect(within(details).getByRole("button", { name: "Slides view" })).toBeEnabled();
    expect(within(details).getByRole("button", { name: "Add images" })).toBeEnabled();
    expect(screen.getByLabelText("Current image")).toHaveTextContent("Image 1 of 2");
    expect(screen.getAllByTestId("rendered-asset")[0]).toHaveTextContent("asset-1");
    expect(
      within(screen.getByRole("navigation", { name: "Image slides" }))
        .getByRole("button", { name: "Show image 1" }),
    ).toHaveTextContent("asset-1");
    expect(
      within(screen.getByRole("navigation", { name: "Image slides" }))
        .getByRole("button", { name: "Show image 2" }),
    ).toHaveTextContent("asset-2");

    fireEvent.click(screen.getByRole("button", { name: "View image full screen" }));
    const viewer = await screen.findByRole("dialog", { name: "Focused image viewer" });
    expect(within(viewer).getByTestId("rendered-asset")).toHaveAttribute(
      "data-variant",
      "viewer",
    );
    expect(within(viewer).getByText("1 / 2")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close full-screen image" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Focused image viewer" })).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Next image" }));
    expect(screen.getByRole("button", { name: "Show image 2" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(screen.getAllByTestId("rendered-asset")[0]).toHaveTextContent("asset-2");
  });

  test("arrow keys move through images on the page and in the focused viewer", async () => {
    vi.mocked(getItem).mockResolvedValue(buildImageFromAssetIds(
      { assetIds: ["asset-1", "asset-2", "asset-3"], title: "Gallery" },
      { id: "image-1", now: 1 },
    ));

    render(<ImageItemPage itemId="image-1" returnHref="/" />);
    const gallery = await screen.findByRole("region", { name: "Image gallery" });

    fireEvent.click(screen.getByRole("button", { name: "Current image actions" }));
    fireEvent.keyDown(await screen.findByRole("menuitem", { name: "Read text" }), { key: "ArrowRight" });
    expect(screen.getByLabelText("Current image")).toHaveTextContent("Image 1 of 3");
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });

    fireEvent.keyDown(document, { key: "ArrowRight" });
    expect(screen.getByLabelText("Current image")).toHaveTextContent("Image 2 of 3");
    expect(within(gallery).getAllByTestId("rendered-asset")[0]).toHaveTextContent("asset-2");

    fireEvent.click(screen.getByRole("button", { name: "View image full screen" }));
    const viewer = await screen.findByRole("dialog", { name: "Focused image viewer" });
    expect(within(viewer).getByText("2 / 3")).toBeInTheDocument();
    fireEvent.keyDown(viewer, { key: "ArrowRight" });
    expect(within(viewer).getByText("3 / 3")).toBeInTheDocument();
    fireEvent.keyDown(viewer, { key: "ArrowRight" });
    expect(within(viewer).getByText("3 / 3")).toBeInTheDocument();
    fireEvent.keyDown(within(viewer).getByRole("button", { name: "Next full-screen image" }), { key: "ArrowLeft" });
    expect(within(viewer).getByText("2 / 3")).toBeInTheDocument();
    fireEvent.click(within(viewer).getByRole("button", { name: "Next full-screen image" }));
    expect(within(viewer).getByText("3 / 3")).toBeInTheDocument();

    fireEvent.click(within(viewer).getByRole("button", { name: "Close full-screen image" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit details" }));
    const editDialog = await screen.findByRole("dialog", { name: "Edit image details" });
    fireEvent.keyDown(within(editDialog).getByLabelText("Title (optional)"), { key: "ArrowLeft" });
    expect(screen.getByLabelText("Current image")).toHaveTextContent("Image 3 of 3");
  });

  test("clicking the focused image zooms in and out, then navigation resets zoom", async () => {
    vi.mocked(getItem).mockResolvedValue(buildImageFromAssetIds(
      { assetIds: ["asset-1", "asset-2"], title: "Gallery" },
      { id: "image-1", now: 1 },
    ));

    render(<ImageItemPage itemId="image-1" returnHref="/" />);
    await screen.findByRole("region", { name: "Image gallery" });
    fireEvent.click(screen.getByRole("button", { name: "View image full screen" }));
    const viewer = await screen.findByRole("dialog", { name: "Focused image viewer" });
    const zoomIn = within(viewer).getByRole("button", { name: "Zoom in image" });
    vi.spyOn(zoomIn, "getBoundingClientRect").mockReturnValue({
      left: 10, top: 20, right: 110, bottom: 120, width: 100, height: 100,
    } as DOMRect);
    fireEvent.click(zoomIn, { clientX: 35, clientY: 50, detail: 1 });
    const zoomOut = within(viewer).getByRole("button", { name: "Zoom out image" });
    expect(zoomOut).toHaveStyle({ width: "200px" });
    fireEvent.click(zoomOut);
    fireEvent.click(within(viewer).getByRole("button", { name: "Zoom in image" }));
    fireEvent.click(within(viewer).getByRole("button", { name: /^Zoom out$/ }));
    expect(within(viewer).getByRole("button", { name: "Zoom in image" })).toBeInTheDocument();

    fireEvent.click(within(viewer).getByRole("button", { name: "Zoom in image" }));
    fireEvent.click(within(viewer).getByRole("button", { name: "Next full-screen image" }));
    expect(within(viewer).getByRole("button", { name: "Zoom in image" })).toBeInTheDocument();
    expect(within(viewer).getByText("2 / 2")).toBeInTheDocument();
  });

  test("renders an opted-in Markdown image note", async () => {
    vi.mocked(getItem).mockResolvedValue(buildImageFromAssetIds(
      { assetIds: ["asset-1"], caption: "## Design details\n\n- Keep the image crisp", captionFormat: "markdown" },
      { id: "image-1", now: 1 },
    ));
    render(<ImageItemPage itemId="image-1" returnHref="/" />);
    const notes = await screen.findByRole("article", { name: "Notes" });
    expect(within(notes).getByRole("heading", { name: "Design details" })).toBeVisible();
    expect(within(notes).getByRole("listitem")).toHaveTextContent("Keep the image crisp");
  });

  test("shows every gallery preview up to fifteen and then moves the preview window", async () => {
    const assetIds = Array.from({ length: 16 }, (_, index) => `asset-${index + 1}`);
    vi.mocked(getItem).mockResolvedValue(
      buildImageFromAssetIds(
        { assetIds, title: "Interface references" },
        { id: "image-1", now: 1 },
      ),
    );

    render(<ImageItemPage itemId="image-1" returnHref="/" />);
    await screen.findByRole("heading", { name: "Interface references" });

    expect(screen.getAllByRole("button", { name: /Show image/ })).toHaveLength(15);
    expect(screen.queryByRole("button", { name: "Show image 16" })).not.toBeInTheDocument();

    for (let index = 0; index < 8; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: "Next image" }));
    }

    expect(screen.getByRole("button", { name: "Show image 16" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Show image/ })).toHaveLength(15);
  });

  test("confirms before removing the current image from a gallery", async () => {
    const image = buildImageFromAssetIds(
      { assetIds: ["asset-1", "asset-2"], title: "Interface references" },
      { id: "image-1", now: 1 },
    );
    const updated = { ...image, assetIds: ["asset-2"] };
    vi.mocked(getItem).mockResolvedValue(image);
    vi.mocked(removeImageAssetAtIndex).mockImplementation(async () => {
      vi.mocked(getItem).mockResolvedValue(updated);
      return updated;
    });

    render(<ImageItemPage itemId="image-1" returnHref="/" />);
    await screen.findByRole("heading", { name: "Interface references" });
    expect(screen.queryByRole("menuitem", { name: "Remove current image" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Current image actions" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Remove current image" }));

    const confirmation = screen.getByRole("dialog", { name: "Remove this image?" });
    fireEvent.click(
      within(confirmation).getByRole("button", { name: "Remove image" }),
    );

    await waitFor(() => {
      expect(removeImageAssetAtIndex).toHaveBeenCalledWith("image-1", 0);
      expect(screen.getByLabelText("Current image", { exact: true })).toHaveTextContent("Image 1 of 1");
    });
  });

  test("shows a useful recovery state when the local image no longer exists", async () => {
    vi.mocked(getItem).mockResolvedValue(null);

    render(<ImageItemPage itemId="missing" returnHref="/" />);

    expect(await screen.findByRole("heading", { name: "Image not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Return to library" })).toHaveAttribute("href", "/");
  });

  test("edits image details from the item page and updates the reading view", async () => {
    const image = buildImageFromAssetIds(
      {
        assetIds: ["asset-1"],
        title: "Checkout references",
        caption: "Old notes",
        sourceUrl: "https://example.com/old",
      },
      { id: "image-1", now: 1 },
    );
    const updated = {
      ...image,
      title: "Checkout flow",
      caption: "A much longer design note.",
      sourceUrl: "https://example.com/new",
    };
    vi.mocked(getItem).mockResolvedValue(image);
    vi.mocked(updateImage).mockImplementation(async () => {
      vi.mocked(getItem).mockResolvedValue(updated);
      return updated;
    });

    render(<ImageItemPage itemId="image-1" returnHref="/" />);
    await screen.findByRole("heading", { name: "Checkout references" });
    fireEvent.click(screen.getByRole("button", { name: "Edit details" }));

    const editDialog = screen.getByRole("dialog", { name: "Edit image details" });

    fireEvent.change(within(editDialog).getByLabelText("Title (optional)"), {
      target: { value: "Checkout flow" },
    });
    fireEvent.change(within(editDialog).getByLabelText("Notes"), {
      target: { value: "A much longer design note." },
    });
    fireEvent.change(within(editDialog).getByLabelText("Source URL (optional)"), {
      target: { value: "https://example.com/new" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(updateImage).toHaveBeenCalledWith("image-1", {
        title: "Checkout flow",
        caption: "A much longer design note.",
        captionFormat: "plain",
        sourceUrl: "https://example.com/new",
      }, { url: "https://example.com/old", title: "Checkout references", notes: { content: "Old notes", format: "plain" } });
      expect(screen.getByRole("article", { name: "Notes" })).toHaveTextContent(
        "A much longer design note.",
      );
    });
  });

  test("opens the organizer and removes an assigned tag", async () => {
    const image = {
      ...buildImageFromAssetIds(
        { assetIds: ["asset-1"], title: "Checkout references" },
        { id: "image-1", now: 1 },
      ),
      tagIds: ["tag-1"],
    };
    const updated = { ...image, tagIds: [] };
    vi.mocked(getItem).mockResolvedValue(image);
    vi.mocked(unassignTagFromItem).mockImplementation(async () => {
      vi.mocked(getItem).mockResolvedValue(updated);
      return updated;
    });

    render(<ImageItemPage itemId="image-1" returnHref="/" />);
    await screen.findByRole("heading", { name: "Checkout references" });
    fireEvent.click(screen.getByRole("button", { name: "Organize" }));
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Organize Checkout references" }))
        .getByRole("button", { name: "Remove tag Checkout" }),
    );

    await waitFor(() => {
      expect(unassignTagFromItem).toHaveBeenCalledWith("image-1", "tag-1");
    });
  });

  test("deletes the image after confirmation and returns to the previous library view", async () => {
    vi.mocked(getItem).mockResolvedValue(
      buildImageFromAssetIds(
        { assetIds: ["asset-1"], title: "Checkout references" },
        { id: "image-1", now: 1 },
      ),
    );
    vi.mocked(deleteItem).mockResolvedValue();

    render(
      <ImageItemPage
        itemId="image-1"
        returnHref="/?collection=design&layout=list"
      />,
    );
    await screen.findByRole("heading", { name: "Checkout references" });
    fireEvent.click(screen.getByRole("button", { name: "Move item to Trash" }));
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Move this item to Trash?" }))
        .getByRole("button", { name: "Move to Trash" }),
    );

    await waitFor(() => {
      expect(deleteItem).toHaveBeenCalledWith("image-1");
      expect(routerPush).toHaveBeenCalledWith("/?collection=design&layout=list");
    });
  });
});


test("moves image to Unsorted with busy protection, error retry, immediate state and retained tags", async () => {
  const original = { ...buildImageFromAssetIds({ assetIds: ["a", "b"], caption: "Keep" }, { id: "unsorted-test", now: 1 }), tagIds: ["t"], collectionIds: ["c"] };
  let stored = original;
  vi.mocked(getItem).mockImplementation(async () => stored);
  vi.mocked(listTags).mockResolvedValue([{ id: "t", name: "Reference", createdAt: 1 }]);
  vi.mocked(listCollections).mockResolvedValue([{ id: "c", name: "Reading", createdAt: 1, pinnedItemIds: [] }]);
  let reject!: (reason: Error) => void;
  vi.mocked(clearCollectionOnItem).mockReset().mockImplementationOnce(() => new Promise((_resolve, no) => { reject = no; })).mockImplementationOnce(async () => {
    stored = { ...original, collectionIds: [], updatedAt: 2 };
    return stored;
  });
  const changed = vi.fn();
  window.addEventListener("keepall:items-changed", changed);
  render(<ImageItemPage itemId="unsorted-test" returnHref="/" />);
  fireEvent.click(await screen.findByRole("button", { name: "Organize" }));
  fireEvent.click(screen.getByRole("button", { name: "Unsorted" }));
  expect(screen.getByRole("button", { name: "Unsorted" })).toBeDisabled();
  reject(new Error("failed"));
  await waitFor(() => expect(screen.getByRole("button", { name: "Unsorted" })).toBeEnabled());
  expect(screen.getByRole("dialog")).toHaveTextContent("Couldn't");
  fireEvent.click(screen.getByRole("button", { name: "Unsorted" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Unsorted" })).toHaveAttribute("aria-pressed", "true"));
  expect(screen.getByRole("dialog")).toHaveTextContent("Reference");
  expect(screen.getByRole("button", { name: "Unsorted" })).toHaveAttribute("aria-pressed", "true");
  expect(clearCollectionOnItem).toHaveBeenCalledTimes(2);
  expect(createCollection).not.toHaveBeenCalled();
  expect(stored).toEqual({ ...original, collectionIds: [], updatedAt: 2 });
  expect(changed).toHaveBeenCalledOnce();
  window.removeEventListener("keepall:items-changed", changed);
});
