import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { buildLink } from "@/domain/link";
import { createCollection, listCollections } from "@/persistence/collections";
import { clearCollectionOnItem, assignCollectionToItem, assignTagToItem, deleteItem, getItem, updateLink } from "@/persistence/items";
import { createTag, listTags } from "@/persistence/tags";
import { ITEMS_CHANGED_EVENT } from "./items-events";
import { LinkItemPage } from "./link-item-page";

vi.mock("@/persistence/items", () => ({ clearCollectionOnItem: vi.fn(), getItem: vi.fn(), deleteItem: vi.fn(), updateLink: vi.fn(), assignTagToItem: vi.fn(), assignCollectionToItem: vi.fn() }));
vi.mock("@/persistence/tags", () => ({ createTag: vi.fn(), listTags: vi.fn() }));
vi.mock("@/persistence/collections", () => ({ createCollection: vi.fn(), listCollections: vi.fn() }));
vi.mock("./library-item-media", () => ({ LibraryItemMedia: () => <div data-testid="link-preview" /> }));

const { routerPush } = vi.hoisted(() => ({ routerPush: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: routerPush }), usePathname: () => "/items/one" }));

describe("LinkItemPage", () => {
  beforeEach(() => {
    vi.mocked(getItem).mockReset();
    vi.mocked(deleteItem).mockReset();
    routerPush.mockReset();
    vi.mocked(updateLink).mockReset();
    vi.mocked(assignTagToItem).mockReset();
    vi.mocked(assignCollectionToItem).mockReset();
    vi.mocked(createTag).mockReset();
    vi.mocked(createCollection).mockReset();
    vi.mocked(listTags).mockResolvedValue([]);
    vi.mocked(listCollections).mockResolvedValue([]);
  });

  test("opens the loaded link and its note while persistence refresh is still pending", () => {
    const link = buildLink({ url: "https://example.com/article", title: "Loaded link", noteContent: "Already loaded note" }, { id: "loaded-link", now: 1 });
    vi.mocked(getItem).mockReturnValue(new Promise(() => {}));
    render(<LinkItemPage itemId={link.id} returnHref="/" initialSnapshot={{ item: link, tags: [], collections: [], animate: true, fromPreview: true }} />);
    expect(screen.getByRole("heading", { level: 1, name: "Loaded link" })).toBeVisible();
    expect(screen.getByText("Already loaded note")).toBeVisible();
    expect(screen.getByRole("button", { name: "Edit details" })).toBeEnabled();
    expect(screen.queryByText("Loading item…")).toBeNull();
  });

  test("organizes an open link without changing its website or personal note", async () => {
    const link = {
      ...buildLink({ url: "https://example.com/article", noteContent: "My notes" }, { id: "l-org", now: 1 }),
      tagIds: ["t1"], collectionIds: ["c1"],
    };
    let stored = link;
    vi.mocked(getItem).mockImplementation(async () => stored);
    vi.mocked(listTags).mockResolvedValue([
      { id: "t1", name: "reference", createdAt: 1 },
      { id: "t2", name: "review", createdAt: 1 },
    ]);
    vi.mocked(listCollections).mockResolvedValue([
      { id: "c1", name: "Reading", createdAt: 1, pinnedItemIds: [] },
      { id: "c2", name: "Design", createdAt: 1, pinnedItemIds: [] },
    ]);
    vi.mocked(createTag).mockResolvedValue({ id: "t2", name: "review", createdAt: 1 });
    vi.mocked(assignTagToItem).mockImplementation(async () => {
      stored = { ...stored, tagIds: ["t1", "t2"] };
      return stored;
    });
    vi.mocked(createCollection).mockResolvedValue({ id: "c2", name: "Design", createdAt: 1, pinnedItemIds: [] });
    vi.mocked(assignCollectionToItem).mockImplementation(async () => {
      stored = { ...stored, collectionIds: ["c2"] };
      return stored;
    });

    render(<LinkItemPage itemId="l-org" returnHref="/" />);
    const details = await screen.findByRole("complementary", { name: "Link details" });
    expect(details).toHaveTextContent("Reading");
    expect(details).toHaveTextContent("reference");
    fireEvent.click(screen.getByRole("button", { name: "Organize" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Add tag" }), { target: { value: "review" } });
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Add tag" }), { key: "Enter" });
    await waitFor(() => expect(assignTagToItem).toHaveBeenCalledWith("l-org", "t2"));
    fireEvent.change(screen.getByRole("textbox", { name: "Move to collection" }), { target: { value: "Design" } });
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Move to collection" }), { key: "Enter" });
    await waitFor(() => expect(assignCollectionToItem).toHaveBeenCalledWith("l-org", "c2"));
    expect(details).toHaveTextContent("Design");
    expect(details).toHaveTextContent("review");
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.getByText("My notes", { selector: "article p" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Source link" })).toHaveAttribute("href", "https://example.com/article");
  });

  test("shows the website preview separately from a Markdown personal note", async () => {
    const link = { ...buildLink({ url: "https://example.com/article", noteContent: "## Why I saved this", noteFormat: "markdown" }, { id: "l1", now: 1 }), previewTitle: "Design article", previewDescription: "Website summary" };
    vi.mocked(getItem).mockResolvedValue(link);

    render(<LinkItemPage itemId="l1" returnHref="/?tag=design" />);

    expect(await screen.findByRole("heading", { level: 1, name: "Design article" })).toBeVisible();
    expect(screen.getByText("Website summary")).toBeVisible();
    expect(screen.queryByTestId("link-preview")).toBeNull();
    expect(screen.getByRole("heading", { name: "Why I saved this" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Source link" })).toHaveAttribute("href", "https://example.com/article");
    expect(screen.getByRole("link", { name: "Back to library" })).toHaveAttribute("href", "/?tag=design");
  });

  test("shows a saved preview image when the link has one", async () => {
    vi.mocked(getItem).mockResolvedValue({ ...buildLink({ url: "https://example.com/article" }, { id: "l3", now: 1 }), previewAssetId: "preview-image" });
    render(<LinkItemPage itemId="l3" returnHref="/" />);
    expect(await screen.findByTestId("link-preview")).toBeVisible();
  });

  test("a saved article has one reading title and retains independent notes and shared item controls", async () => {
    const article = { title: "Cool URIs don't change", text: "Persistent identifiers make references useful.", sourceUrl: "https://example.com/article", author: "Tim Writer", capturedAt: 100 };
    vi.mocked(getItem).mockResolvedValue({ ...buildLink({ url: article.sourceUrl, noteContent: "My own research", title: "Reading reference" }, { id: "reader", now: 1 }), article, previewTitle: "Duplicate page title", previewAssetId: "preview-image" });
    render(<LinkItemPage itemId="reader" returnHref="/" />);
    expect(await screen.findByRole("heading", { level: 1, name: article.title })).toBeVisible();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.queryByTestId("link-preview")).toBeNull();
    expect(screen.getByRole("heading", { name: "My note" })).toBeVisible();
    expect(screen.getByText("My own research")).toBeVisible();
    expect(screen.getByRole("button", { name: "Edit details" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Source link" })).toHaveAttribute("href", article.sourceUrl);
  });

  test("updates the preview when enrichment finishes after the page opens", async () => {
    const link = buildLink({ url: "https://example.com/article", noteContent: "My note" }, { id: "l4", now: 1 });
    vi.mocked(getItem).mockResolvedValueOnce(link).mockResolvedValue({ ...link, previewTitle: "Fetched title", previewDescription: "Fetched summary" });
    render(<LinkItemPage itemId="l4" returnHref="/" />);
    expect(await screen.findByRole("heading", { level: 1, name: "https://example.com/article" })).toBeVisible();
    fireEvent(window, new Event(ITEMS_CHANGED_EVENT));
    expect(await screen.findByRole("heading", { level: 1, name: "Fetched title" })).toBeVisible();
    expect(screen.getByText("Fetched summary")).toBeVisible();
    expect(screen.getByText("My note", { selector: "article p" })).toBeVisible();
  });

  test("adds a note to a link without replacing its fetched preview", async () => {
    const link = { ...buildLink({ url: "https://example.com/article" }, { id: "l2", now: 1 }), previewTitle: "Design article", previewDescription: "Website summary" };
    vi.mocked(getItem).mockResolvedValueOnce(link).mockResolvedValue({ ...link, noteContent: "My own note" });
    vi.mocked(updateLink).mockResolvedValue({ ...link, noteContent: "My own note" });

    render(<LinkItemPage itemId="l2" returnHref="/" />);
    fireEvent.click(await screen.findByRole("button", { name: "Edit details" }));
    fireEvent.change(screen.getByRole("textbox", { name: "My note (optional)" }), { target: { value: "My own note" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(updateLink).toHaveBeenCalledWith("l2", { url: "https://example.com/article", title: "", noteContent: "My own note", noteFormat: "plain" }, { url: "https://example.com/article", title: "", notes: { content: "", format: "plain" } }));
    expect(await screen.findByText("My own note")).toBeVisible();
    expect(screen.getByText("Website summary")).toBeVisible();
  });
  test("deletes an open link only after confirmation and returns to the library", async () => {
    vi.mocked(getItem).mockResolvedValue(buildLink({ url: "https://example.com/article" }, { id: "l-delete", now: 1 }));
    vi.mocked(deleteItem).mockResolvedValue();
    render(<LinkItemPage itemId="l-delete" returnHref="/?collection=reading" />);
    fireEvent.click(await screen.findByRole("button", { name: "Move link to Trash" }));
    expect(screen.getByRole("dialog", { name: "Move this link to Trash?" })).toBeVisible();
    expect(deleteItem).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(deleteItem).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Move link to Trash" }));
    fireEvent.click(screen.getByRole("button", { name: "Move to Trash" }));
    await waitFor(() => expect(deleteItem).toHaveBeenCalledWith("l-delete"));
    expect(routerPush).toHaveBeenCalledWith("/?collection=reading");
  });

  test("keeps the link available when deletion fails", async () => {
    vi.mocked(getItem).mockResolvedValue(buildLink({ url: "https://example.com/article" }, { id: "l-failure", now: 1 }));
    vi.mocked(deleteItem).mockRejectedValue(new Error("Storage unavailable"));
    render(<LinkItemPage itemId="l-failure" returnHref="/" />);
    fireEvent.click(await screen.findByRole("button", { name: "Move link to Trash" }));
    fireEvent.click(screen.getByRole("button", { name: "Move to Trash" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't move link to Trash.");
    expect(routerPush).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("link", { name: "Source link" })).toHaveAttribute("href", "https://example.com/article");
  });

});


test("moves link to Unsorted with busy protection, error retry, immediate state and retained tags", async () => {
  const original = { ...buildLink({ url: "https://example.com", noteContent: "Keep" }, { id: "unsorted-test", now: 1 }), tagIds: ["t"], collectionIds: ["c"] };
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
  render(<LinkItemPage itemId="unsorted-test" returnHref="/" />);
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
