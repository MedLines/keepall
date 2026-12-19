import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { useLibraryBookmarksImport } from "./library-bookmarks-import";
import { Button } from "@/components/ui/primitives/button";

const importer = vi.hoisted(() => {
  class BookmarksHtmlParseError extends Error {}
  return {
    BookmarksHtmlParseError,
    importBookmarksHtmlMerge: vi.fn(async (_html: string, _options: unknown) => ({ added: 2, merged: 0, skipped: 1, skippedRows: [], addedLinkIds: ["a", "b"] })),
  };
});
vi.mock("@/persistence/bookmarks-html-import", () => importer);
const items = vi.hoisted(() => ({ deleteItem: vi.fn(async (_id: string) => {}) }));
vi.mock("@/persistence/items", () => items);
vi.mock("./product-analytics", () => ({ trackEvent: vi.fn() }));

let picked: File | null = new File(["<DL><DT><A HREF=\"https://example.com\">Example</A></DL>"], "bookmarks.html", { type: "text/html" });

function Harness() {
  const bookmarks = useLibraryBookmarksImport(vi.fn());
  return <div>
    <Button onClick={bookmarks.start}>import</Button>
    {bookmarks.notice}
    {bookmarks.error ? <p role="alert">{bookmarks.error}</p> : null}
  </div>;
}

beforeEach(() => {
  importer.importBookmarksHtmlMerge.mockClear();
  items.deleteItem.mockClear();
  // The file picker: report the picked file, or a cancel, as soon as it opens.
  vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (this: HTMLInputElement) {
    if (picked) {
      Object.defineProperty(this, "files", { configurable: true, value: [picked] });
      this.dispatchEvent(new Event("change"));
    } else this.dispatchEvent(new Event("cancel"));
  });
});
afterEach(() => vi.restoreAllMocks());

describe("useLibraryBookmarksImport", () => {
  test("imports the picked file without asking which collection wins, then offers undo", async () => {
    render(<Harness />);
    await act(async () => fireEvent.click(screen.getByText("import")));
    expect(importer.importBookmarksHtmlMerge).toHaveBeenCalledWith(expect.stringContaining("example.com"), { collectionPolicy: "keep" });
    expect(screen.getByText("Imported 2 bookmarks. 1 skipped.")).toBeVisible();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Remove the imported bookmarks" })));
    expect(items.deleteItem.mock.calls.map(([id]) => id)).toEqual(["a", "b"]);
  });

  test("does nothing when the picker closes without a file", async () => {
    picked = null;
    render(<Harness />);
    await act(async () => fireEvent.click(screen.getByText("import")));
    expect(importer.importBookmarksHtmlMerge).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
