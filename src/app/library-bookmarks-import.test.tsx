import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { PROGRESS_INTERVAL_MS, startNotice, useLibraryBookmarksImport } from "./library-bookmarks-import";
import { Button } from "@/components/ui/primitives/button";

const importer = vi.hoisted(() => {
  class BookmarksHtmlParseError extends Error {}
  class BookmarksHtmlImportInterruptedError extends Error {
    constructor(readonly summary: unknown) { super("stopped"); }
  }
  const writes = { addedLinkIds: ["a", "b"], createdCollectionIds: ["c"], createdTagIds: [] };
  return {
    BookmarksHtmlParseError,
    BookmarksHtmlImportInterruptedError,
    writes,
    importBookmarksHtmlMerge: vi.fn(async (_html: string, options: { onProgress?: (done: number, total: number) => void; signal?: AbortSignal }) => {
      options.onProgress?.(1, 3);
      return { added: 2, merged: 0, skipped: 1, skippedRows: [], ...writes, cancelled: false as boolean };
    }),
    undoBookmarksHtmlImport: vi.fn(async (_writes: unknown) => {}),
  };
});
vi.mock("@/persistence/bookmarks-html-import", () => importer);
vi.mock("./product-analytics", () => ({ trackEvent: vi.fn() }));

/** What the next file picker does: choose this file, report a cancel, or never answer. */
let picker: File | "cancel" | "silent" = new File(["<DL><DT><A HREF=\"https://example.com\">Example</A></DL>"], "bookmarks.html", { type: "text/html" });

function Harness() {
  const bookmarks = useLibraryBookmarksImport(vi.fn());
  return <div>
    <Button onClick={bookmarks.start}>import</Button>
    <span data-testid="busy">{String(bookmarks.busy)}</span>
    <span data-testid="running">{String(bookmarks.running)}</span>
    {bookmarks.notice}
  </div>;
}

beforeEach(() => {
  importer.importBookmarksHtmlMerge.mockClear();
  importer.undoBookmarksHtmlImport.mockClear();
  vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (this: HTMLInputElement) {
    if (picker === "silent") return;
    if (picker === "cancel") return void this.dispatchEvent(new Event("cancel"));
    Object.defineProperty(this, "files", { configurable: true, value: [picker] });
    this.dispatchEvent(new Event("change"));
  });
});
afterEach(() => vi.restoreAllMocks());

describe("useLibraryBookmarksImport", () => {
  test("imports the picked file without asking which collection wins, then offers undo of everything it made", async () => {
    render(<Harness />);
    await act(async () => fireEvent.click(screen.getByText("import")));
    expect(importer.importBookmarksHtmlMerge).toHaveBeenCalledWith(expect.stringContaining("example.com"), expect.objectContaining({ collectionPolicy: "keep", signal: expect.any(AbortSignal) }));
    expect(screen.getByRole("status")).toHaveTextContent("Imported 2 bookmarks. 1 skipped.");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Remove the imported bookmarks" })));
    expect(importer.undoBookmarksHtmlImport).toHaveBeenCalledWith(expect.objectContaining(importer.writes));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  test("shows progress with Cancel in the notice while it runs", async () => {
    let finish!: () => void;
    let signal!: AbortSignal;
    importer.importBookmarksHtmlMerge.mockImplementationOnce((_html, options) => new Promise((resolve) => {
      options.onProgress?.(1, 4);
      signal = options.signal!;
      finish = () => resolve({ added: 1, merged: 0, skipped: 0, skippedRows: [], ...importer.writes, cancelled: true });
    }));
    render(<Harness />);
    await act(async () => fireEvent.click(screen.getByText("import")));
    expect(screen.getByText("Importing bookmarks… 1 of 4")).toBeInTheDocument();
    expect(screen.getByTestId("running")).toHaveTextContent("true");
    fireEvent.click(screen.getByRole("button", { name: "Cancel the bookmarks import" }));
    expect(signal.aborted).toBe(true);
    await act(async () => finish());
    expect(screen.getByRole("status")).toHaveTextContent("Import canceled. Kept 1 bookmark.");
    expect(screen.getByTestId("running")).toHaveTextContent("false");
  });

  test("updates the count at most every interval, always shows the last one, and announces only start and finish", async () => {
    let now = 1_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    let progress!: (done: number, total: number) => void;
    let finish!: () => void;
    importer.importBookmarksHtmlMerge.mockImplementationOnce((_html, options) => new Promise((resolve) => {
      progress = options.onProgress!;
      finish = () => resolve({ added: 3000, merged: 0, skipped: 0, skippedRows: [], ...importer.writes, cancelled: false });
    }));
    render(<Harness />);
    await act(async () => fireEvent.click(screen.getByText("import")));
    act(() => { for (let done = 0; done < 3000; done += 1) progress(done, 3000); });
    expect(screen.getByText("Importing bookmarks… 0 of 3,000")).toBeInTheDocument();
    now += PROGRESS_INTERVAL_MS;
    act(() => { progress(1200, 3000); progress(1201, 3000); });
    expect(screen.getByText("Importing bookmarks… 1,200 of 3,000")).toBeInTheDocument();
    act(() => progress(3000, 3000));
    expect(screen.getByText("Importing bookmarks… 3,000 of 3,000")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/^Reading your bookmarks…$/);
    await act(async () => finish());
    expect(screen.getByRole("status")).toHaveTextContent("Imported 3,000 bookmarks.");
  });

  test("a failure partway stays in the notice and offers undo of what was written", async () => {
    importer.importBookmarksHtmlMerge.mockRejectedValueOnce(new importer.BookmarksHtmlImportInterruptedError({ added: 2, ...importer.writes }));
    render(<Harness />);
    await act(async () => fireEvent.click(screen.getByText("import")));
    expect(screen.getByRole("status")).toHaveTextContent("The import stopped after 2 bookmarks. Try again.");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Remove the imported bookmarks" })));
    expect(importer.undoBookmarksHtmlImport).toHaveBeenCalledOnce();
  });

  test.each(["cancel", "silent"] as const)("is never busy while the picker is open or closed without a file (%s)", async (outcome) => {
    picker = outcome;
    render(<Harness />);
    await act(async () => fireEvent.click(screen.getByText("import")));
    expect(screen.getByTestId("busy")).toHaveTextContent("false");
    expect(importer.importBookmarksHtmlMerge).not.toHaveBeenCalled();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});

describe("startNotice", () => {
  test("a running import wins over a sample notice; otherwise the sample notice comes first", () => {
    expect(startNotice("sample", { running: true, notice: "progress" })).toBe("progress");
    expect(startNotice("sample", { running: false, notice: "result" })).toBe("sample");
    expect(startNotice(null, { running: false, notice: "result" })).toBe("result");
    expect(startNotice(null, { running: false, notice: null })).toBeNull();
  });
});
