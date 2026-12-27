import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createRef, useState, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { buildNote } from "@/domain/note";
import type { Item } from "@/domain/item";
import { LibraryMainGrid, type LibraryPreviewHandle } from "./library-main-grid";
import { DEFAULT_SHORTCUTS } from "@/domain/keyboard-shortcuts";
import { putKeyboardShortcuts } from "@/persistence/library-preferences";
import { Button } from "@/components/ui/primitives/button";

// The real one places cards by measured size, which jsdom doesn't have.
vi.mock("./library-masonry", async (importOriginal) => ({
  ...await importOriginal<object>(),
  LibraryMasonry: ({ items, renderItem }: { items: Item[]; renderItem: (item: Item) => ReactNode }) => <ol>{items.map(item => renderItem(item))}</ol>,
}));

const notes = ["Alpha", "Beta", "Gamma"].map((title, i) => buildNote(
  { title, content: `${title} body` }, { id: title.toLowerCase(), now: i },
));

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

test("list columns respond to width and the chosen limit; vertical arrows follow rows", async () => {
  const width = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1400);
  let resize: ResizeObserverCallback;
  vi.stubGlobal("ResizeObserver", class {
    constructor(callback: ResizeObserverCallback) { resize = callback; }
    observe() {} unobserve() {} disconnect() {}
  });
  const scrollRef = createRef<HTMLElement>();
  const items = [...notes, buildNote({ title: "Delta", content: "body" }, { id: "delta", now: 4 })];
  const props = { visibleItems: items, scopeKey: "all", layout: "list" as const, scrollRef, empty: null,
    selectedIds: new Set<string>(), onSelectIds: vi.fn(), onOpenItem: vi.fn(),
    renderItem: (item: Item) => <li key={item.id} tabIndex={0} data-item-id={item.id}>{item.title}</li> };
  const { rerender } = render(<LibraryMainGrid {...props} listColumns="3" />);
  const list = screen.getByRole("list", { name: "Library items" });
  expect(list.style.gridTemplateColumns).toBe("repeat(3, minmax(0, 1fr))");
  act(() => screen.getByText("Alpha").focus());
  fireEvent.keyDown(screen.getByText("Alpha"), { key: "ArrowDown" });
  await waitFor(() => expect(screen.getByText("Delta")).toHaveFocus());
  act(() => resize([{ contentRect: { width: 900 } } as ResizeObserverEntry], {} as ResizeObserver));
  expect(list.style.gridTemplateColumns).toBe("repeat(3, minmax(0, 1fr))");
  rerender(<LibraryMainGrid {...props} listColumns="auto" />);
  expect(list.style.gridTemplateColumns).toBe("repeat(2, minmax(0, 1fr))");
  rerender(<LibraryMainGrid {...props} listColumns="1" />);
  expect(list.style.gridTemplateColumns).toBe("repeat(1, minmax(0, 1fr))");
  width.mockRestore();
});

test("switching layout brings focus back to a card that had it, and leaves it alone anywhere else", async () => {
  const scrollRef = createRef<HTMLElement>();
  const props = { visibleItems: notes, scopeKey: "all", scrollRef, empty: null,
    selectedIds: new Set<string>(), onSelectIds: vi.fn(), onOpenItem: vi.fn(),
    renderItem: (item: Item) => <li key={item.id} tabIndex={0} data-item-id={item.id}>{item.title}</li> };
  const page = (layout: "grid" | "list") => <main ref={scrollRef}><Button>Elsewhere</Button><LibraryMainGrid {...props} layout={layout} /></main>;
  const twoFrames = () => act(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const { rerender } = render(page("list"));
  act(() => screen.getByText("Alpha").focus());
  fireEvent.keyDown(screen.getByText("Alpha"), { key: "ArrowDown" });
  await waitFor(() => expect(screen.getByText("Beta")).toHaveFocus());

  // The other layout draws the cards again.
  rerender(page("grid"));
  await waitFor(() => expect(screen.getByText("Beta")).toHaveFocus());

  act(() => screen.getByRole("button", { name: "Elsewhere" }).focus());
  rerender(page("list"));
  await twoFrames();
  expect(screen.getByRole("button", { name: "Elsewhere" })).toHaveFocus();
});

function setup(selectedIds = new Set<string>()) {
  const open = vi.fn();
  const select = vi.fn();
  const scrollRef = createRef<HTMLElement>();
  const previewRef = createRef<LibraryPreviewHandle>();
  function Harness() {
    const [selection, setSelection] = useState(selectedIds);
    return <main ref={scrollRef}><Button onClick={() => previewRef.current?.openPreview()}>Preview results</Button><Button onClick={() => previewRef.current?.openPreview("gamma")}>Preview Gamma</Button><LibraryMainGrid ref={previewRef}
    visibleItems={notes} scopeKey="all" layout="list" scrollRef={scrollRef}
    empty={null} selectedIds={selection} onSelectIds={ids => { select(ids); setSelection(ids); }} onOpenItem={open}
    renderItem={item => <li key={item.id} data-item-id={item.id} tabIndex={0} aria-label={item.title}>
      {item.title}<Button>{`Actions ${item.title}`}</Button>
    </li>}
  /></main>;
  }
  render(<Harness />);
  return { open, select, alpha: screen.getByRole("listitem", { name: "Alpha" }) };
}

describe("Library keyboard browsing", () => {
  test("reassigning preview replaces Space on the focused item", async () => {
    await putKeyboardShortcuts({ ...DEFAULT_SHORTCUTS, preview: "Ctrl+KeyJ" });
    const { alpha } = setup();
    await screen.findByText(/Ctrl\+J previews/);
    act(() => alpha.focus());
    fireEvent.keyDown(alpha, { key: " ", code: "Space" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.keyDown(alpha, { key: "j", code: "KeyJ", ctrlKey: true });
    expect(await screen.findByRole("dialog", { name: "Alpha" })).toHaveTextContent("Alpha body");
  });
  test("toolbar entry starts with the first result and then reuses the last focused item", async () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Preview results" }));
    const dialog = await screen.findByRole("dialog", { name: "Alpha" });
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    const beta = screen.getByRole("listitem", { name: "Beta" });
    act(() => beta.focus());
    fireEvent.click(screen.getByRole("button", { name: "Preview results" }));
    expect(await screen.findByRole("dialog", { name: "Beta" })).toHaveTextContent("Beta body");
  });

  test("item entry starts from the requested result and restores focus there", async () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Preview Gamma" }));
    const dialog = await screen.findByRole("dialog", { name: "Gamma" });
    fireEvent.click(screen.getByRole("button", { name: "Close preview" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() => expect(screen.getByRole("listitem", { name: "Gamma" })).toHaveFocus());
    expect(dialog).not.toBeInTheDocument();
  });

  test("moves focus in result order without wrapping and opens the focused item", async () => {
    const { alpha, open } = setup();
    alpha.focus();
    fireEvent.keyDown(alpha, { key: "ArrowDown" });
    const beta = screen.getByRole("listitem", { name: "Beta" });
    await waitFor(() => expect(beta).toHaveFocus());
    fireEvent.keyDown(beta, { key: "Enter" });
    expect(open).toHaveBeenCalledWith(notes[1]);
    fireEvent.keyDown(beta, { key: "ArrowRight" });
    const gamma = screen.getByRole("listitem", { name: "Gamma" });
    await waitFor(() => expect(gamma).toHaveFocus());
    fireEvent.keyDown(gamma, { key: "ArrowRight" });
    expect(gamma).toHaveFocus();
  });

  test("keeps one preview open across items and returns focus to the last previewed card", async () => {
    const { alpha } = setup();
    alpha.focus();
    fireEvent.keyDown(alpha, { key: " ", code: "Space" });
    const dialog = await screen.findByRole("dialog", { name: "Alpha" });
    expect(dialog).toHaveTextContent("Alpha body");
    fireEvent.keyDown(dialog, { key: "ArrowRight" });
    await waitFor(() => expect(screen.getByRole("dialog", { name: "Beta" })).toBe(dialog));
    expect(dialog).toHaveTextContent("Beta body");
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() => expect(screen.getByRole("listitem", { name: "Beta" })).toHaveFocus());
  });

  for (const entry of ["button", "Enter"]) {
    test(`opening the full item with ${entry} dismisses preview and forwards the selected item`, async () => {
      const { alpha, open } = setup();
      act(() => alpha.focus());
      fireEvent.keyDown(alpha, { key: " ", code: "Space" });
      const dialog = await screen.findByRole("dialog", { name: "Alpha" });
      fireEvent.keyDown(dialog, { key: "ArrowRight" });
      await screen.findByRole("dialog", { name: "Beta" });
      if (entry === "button") fireEvent.click(screen.getByRole("button", { name: "Open full item" }), { detail: 1 });
      else fireEvent.keyDown(dialog, { key: "Enter" });
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      expect(open).toHaveBeenCalledWith(notes[1], entry === "button", true);
    });
  }

  test("extends and contracts a range while preserving an unrelated selection", async () => {
    const { alpha, select } = setup(new Set(["hidden"]));
    alpha.focus();
    fireEvent.keyDown(alpha, { key: "ArrowDown", shiftKey: true });
    const beta = screen.getByRole("listitem", { name: "Beta" });
    await waitFor(() => expect(beta).toHaveFocus());
    expect(select).toHaveBeenLastCalledWith(new Set(["hidden", "alpha", "beta"]));
    fireEvent.keyDown(beta, { key: "ArrowDown", shiftKey: true });
    const gamma = screen.getByRole("listitem", { name: "Gamma" });
    await waitFor(() => expect(gamma).toHaveFocus());
    expect(select).toHaveBeenLastCalledWith(new Set(["hidden", "alpha", "beta", "gamma"]));
    fireEvent.keyDown(gamma, { key: "ArrowUp", shiftKey: true });
    await waitFor(() => expect(beta).toHaveFocus());
    expect(select).toHaveBeenLastCalledWith(new Set(["hidden", "alpha", "beta"]));
  });

  test("starts a new selection range after focus moves independently", async () => {
    const { alpha, select } = setup();
    alpha.focus();
    fireEvent.keyDown(alpha, { key: "ArrowDown", shiftKey: true });
    await waitFor(() => expect(screen.getByRole("listitem", { name: "Beta" })).toHaveFocus());
    const gamma = screen.getByRole("listitem", { name: "Gamma" });
    gamma.focus();
    fireEvent.keyDown(gamma, { key: "ArrowUp", shiftKey: true });
    expect(select).toHaveBeenLastCalledWith(new Set(["alpha", "beta", "gamma"]));
  });

  test("leaves nested actions and modified shortcuts alone", () => {
    const { alpha, open } = setup();
    const actions = screen.getByRole("button", { name: "Actions Alpha" });
    actions.focus();
    fireEvent.keyDown(actions, { key: " " });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    alpha.focus();
    fireEvent.keyDown(alpha, { key: "Enter", ctrlKey: true });
    expect(open).not.toHaveBeenCalled();
  });
});
