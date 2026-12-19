import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { OPEN_CAPTURE_EVENT } from "./capture-events";
import { DEFAULT_LIBRARY_LAYOUT, DEFAULT_LIBRARY_SORT, type LibraryViewState } from "@/domain/library-view";
import { LibraryEmptyState, getEmptyStateKind, entireLibrarySearch } from "./library-empty-state";

describe("LibraryEmptyState", () => {
  test("offers a first save in a new library", () => {
    render(<LibraryEmptyState kind="first-save" message="No items yet." onClearFilters={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Start your library" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Import your bookmarks" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Import backup" })).toHaveAttribute("href", "/settings#backup-heading");
    expect(screen.getByRole("link", { name: "Getting started" })).toHaveAttribute("href", "/help/getting-started");
    expect(screen.getByRole("button", { name: "Save your first item" })).toHaveAccessibleDescription("Add a link, a note, or a file from your device.");
  });

  test("offers four start cards: save, samples, import and the Chrome extension in a new tab", () => {
    const onTry = vi.fn();
    render(<LibraryEmptyState kind="first-save" message="No items yet." onClearFilters={vi.fn()} samples={{ onTry, busy: false, error: null }} />);
    fireEvent.click(screen.getByRole("button", { name: "Try with sample items" }));
    expect(onTry).toHaveBeenCalledOnce();
    const extension = screen.getByRole("link", { name: /^Get the Chrome extension\s*\(opens in a new tab\)$/ });
    expect(extension).toHaveAttribute("href", expect.stringContaining("chromewebstore.google.com"));
    expect(extension).toHaveAttribute("target", "_blank");
    expect(extension).toHaveAccessibleDescription("Save any page, picture, or selection while you browse.");
  });

  test("points to the capture guide once Keepall Capture is installed", () => {
    vi.stubGlobal("chrome", { runtime: { sendMessage: vi.fn() } });
    render(<LibraryEmptyState kind="first-save" message="No items yet." onClearFilters={vi.fn()} />);
    expect(screen.getByRole("link", { name: "Save while you browse" })).toHaveAttribute("href", "/help/chrome-capture");
    expect(screen.queryByRole("link", { name: /Get the Chrome extension/ })).not.toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  test("marks the sample card busy while samples are added and shows a failure", () => {
    render(<LibraryEmptyState kind="first-save" message="No items yet." onClearFilters={vi.fn()} samples={{ onTry: vi.fn(), busy: true, error: "Couldn’t add the sample items. Try again." }} />);
    const card = screen.getByRole("button", { name: "Try with sample items" });
    expect(card).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Adding sample items…");
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn’t add the sample items");
  });

  test("offers samples only in a new library", () => {
    render(<LibraryEmptyState kind="collection" message="No items in this collection." onClearFilters={vi.fn()} samples={{ onTry: vi.fn(), busy: false, error: null }} />);
    expect(screen.queryByRole("button", { name: "Try with sample items" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Import your bookmarks" })).not.toBeInTheDocument();
  });

  test.each([
    ["collection", "No items in this collection."],
    ["unsorted", "No unsorted items."],
  ] as const)("offers a save action for an empty %s view", (kind, message) => {
    render(<LibraryEmptyState kind={kind} message={message} onClearFilters={vi.fn()} />);
    const onOpen = vi.fn();
    window.addEventListener(OPEN_CAPTURE_EVENT, onOpen);
    fireEvent.click(screen.getByRole("button", { name: "Save an item" }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    window.removeEventListener(OPEN_CAPTURE_EVENT, onOpen);
  });

  test("explains an empty trash without save or import actions", () => {
    render(<LibraryEmptyState kind="trash" message="Trash is empty." onClearFilters={vi.fn()} />);
    expect(screen.getByText("Trash is empty.")).toBeInTheDocument();
    expect(screen.getByText(/restore them or empty the trash/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /save/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  test("lets a filtered empty view clear its filters", () => {
    const onClearFilters = vi.fn();
    render(<LibraryEmptyState kind="filtered" message="No matching items." onClearFilters={onClearFilters} />);
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(onClearFilters).toHaveBeenCalledTimes(1);
  });
});

const baseView: LibraryViewState = { q: "", collection: null, unsorted: false, tag: null, type: null, layout: DEFAULT_LIBRARY_LAYOUT, sort: DEFAULT_LIBRARY_SORT, item: null, slide: 0 };

describe("empty state scope", () => {
  test("shows first-save only for an empty active unfiltered library", () => {
    expect(getEmptyStateKind(baseView, false, 0)).toBe("first-save");
    expect(getEmptyStateKind(baseView, false, 1)).toBe("library");
    expect(getEmptyStateKind({ ...baseView, collection: "work" }, false, 0)).toBe("collection");
    expect(getEmptyStateKind({ ...baseView, trash: true }, false, 0)).toBe("trash");
    expect(getEmptyStateKind({ ...baseView, unsorted: true }, false, 0)).toBe("unsorted");
    expect(getEmptyStateKind({ ...baseView, type: "image" }, false, 0)).toBe("filtered");
    expect(getEmptyStateKind({ ...baseView, q: "plan" }, true, 0)).toBe("filtered");
  });

  test.each([{ collection: "work" }, { unsorted: true }, { tag: "tag" }, { type: "image" as const }])("broader search preserves the query and clears item scope %o", scope => {
    expect(entireLibrarySearch({ ...baseView, ...scope, q: "a plan", item: "old", slide: 2 })).toEqual({ q: "a plan", collection: null, unsorted: false, tag: null, type: null, item: null, slide: 0 });
  });

  test.each([{ trash: true, collection: "work" }, { collections: true }, { tags: true }, {}])("does not broaden Trash, overview, or whole-library searches %o", scope => {
    expect(entireLibrarySearch({ ...baseView, ...scope, q: "plan" })).toBeNull();
  });

  test("does not offer broader search without a query", () => {
    expect(entireLibrarySearch({ ...baseView, collection: "work", q: "  " })).toBeNull();
  });

  test("names query and scope and offers both recovery actions", () => {
    const broader = vi.fn();
    const clear = vi.fn();
    render(<LibraryEmptyState kind="filtered" message="No matching items." query="quarterly" scope="Work · image items" onClearFilters={clear} onSearchEntireLibrary={broader} />);
    expect(screen.getByRole("heading")).toHaveTextContent("quarterly");
    expect(screen.getByText("Searching Work · image items")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Search entire library" }));
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(broader).toHaveBeenCalledOnce();
    expect(clear).toHaveBeenCalledOnce();
  });

  test("the bookmarks card runs the library's bookmarks import, and keeps its box while busy", () => {
    const onImport = vi.fn();
    const { rerender } = render(<LibraryEmptyState kind="first-save" message="No items yet." onClearFilters={vi.fn()} bookmarks={{ onImport, busy: false, error: null }} />);
    fireEvent.click(screen.getByRole("button", { name: "Import your bookmarks" }));
    expect(onImport).toHaveBeenCalledOnce();
    rerender(<LibraryEmptyState kind="first-save" message="No items yet." onClearFilters={vi.fn()} bookmarks={{ onImport, busy: true, error: "That file has no bookmarks to import." }} />);
    const card = screen.getByRole("button", { name: "Import your bookmarks" });
    expect(card).toHaveAttribute("aria-busy", "true");
    expect(card).toBeEnabled();
    fireEvent.click(card);
    expect(onImport).toHaveBeenCalledOnce();
    expect(screen.getByRole("status")).toHaveTextContent("Importing your bookmarks…");
    expect(screen.getByRole("alert")).toHaveTextContent("no bookmarks");
  });

  test("without a bookmarks import, the card falls back to the bulk-import path", () => {
    const onOpen = vi.fn();
    window.addEventListener(OPEN_CAPTURE_EVENT, onOpen);
    render(<LibraryEmptyState kind="first-save" message="No items yet." onClearFilters={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Import your bookmarks" }));
    expect(onOpen.mock.calls[0][0].detail).toEqual({ bulkImport: true });
    window.removeEventListener(OPEN_CAPTURE_EVENT, onOpen);
  });
});
