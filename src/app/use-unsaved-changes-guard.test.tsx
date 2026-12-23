import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { StrictMode, useEffect, useState, type ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ConfirmDialog } from "@/components/ui/composed/confirm-dialog";
import { Button } from "@/components/ui/primitives/button";
import { ItemNavigationHistory } from "./item-route-viewer";
import { useDirtyDismissal } from "./use-dirty-dismissal";

// jsdom has no Navigation API, so these cover the way back that older browsers take; e2e/unsaved-text.spec.ts covers both.

function Editor({ name, busy = false, onClose = () => {} }: { name: string; busy?: boolean; onClose?: () => void }) {
  const [open, setOpen] = useState(true);
  const [saved, setSaved] = useState("");
  const [text, setText] = useState("");
  const dismissal = useDirtyDismissal(open && text !== saved, () => { onClose(); setOpen(false); }, busy);
  if (!open) return null;
  return <section aria-label={name} onFocusCapture={dismissal.rememberFocus}>
    <input aria-label={`${name} text`} value={text} onChange={(event) => setText(event.target.value)} />
    <Button onClick={() => setSaved(text)}>{`Save ${name}`}</Button>
    <ConfirmDialog {...dismissal.confirmationProps} title={`Discard ${name}?`} />
  </section>;
}

/** Stands in for Next's router and the library, which follow the address on every popstate they hear. */
const routed = vi.fn();
function Router() {
  useEffect(() => {
    const hear = () => routed(window.location.pathname);
    window.addEventListener("popstate", hear);
    return () => window.removeEventListener("popstate", hear);
  }, []);
  return null;
}

/** The layout's order: ItemNavigationHistory subscribes first. Strict Mode mounts every effect twice. */
function App({ children }: { children: ReactNode }) {
  return <StrictMode><ItemNavigationHistory /><Router />{children}</StrictMode>;
}

beforeEach(() => {
  routed.mockReset();
  window.history.replaceState({ page: "library" }, "", "/library");
  window.history.pushState({ page: "item" }, "", "/items/one");
});

afterEach(() => { Reflect.deleteProperty(window, "navigation"); });

/** Firefox can leave a traversal's `committed` pending when Back is pressed twice quickly, though it arrives. */
function useStalledNavigationApi() {
  const entries = ["library", "item"];
  const here = () => (window.history.state as { page: string }).page;
  const pending = new Promise<never>(() => {});
  Object.defineProperty(window, "navigation", { configurable: true, value: {
    get currentEntry() { return { key: here() }; },
    traverseTo(key: string) {
      window.history.go(entries.indexOf(key) - entries.indexOf(here()));
      return { committed: pending, finished: pending };
    },
    addEventListener() {}, removeEventListener() {},
  } });
}

function edit(name: string, text = "Typed") {
  fireEvent.change(screen.getByLabelText(`${name} text`), { target: { value: text } });
}

async function goBack() {
  await act(async () => {
    window.history.back();
    await new Promise((resolve) => window.setTimeout(resolve, 30));
  });
}

function answer(name: string, button: "Keep editing" | "Discard changes") {
  return act(async () => {
    fireEvent.click(within(await screen.findByRole("dialog", { name: `Discard ${name}?` })).getByRole("button", { name: button }));
    await new Promise((resolve) => window.setTimeout(resolve, 30));
  });
}

function reloadAsks() {
  return !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
}

test("Back asks, and staying keeps the text and address without telling the router", async () => {
  render(<App><Editor name="note" /></App>);
  edit("note");
  await goBack();
  await answer("note", "Keep editing");
  expect(screen.getByLabelText("note text")).toHaveValue("Typed");
  expect(window.location.pathname).toBe("/items/one");
  expect(window.history.state).toEqual({ page: "item" });
  expect(routed).not.toHaveBeenCalled();
  await goBack();
  expect(await screen.findByRole("dialog", { name: "Discard note?" })).toBeVisible();
});

test("discarding closes the editor and goes back once", async () => {
  const onClose = vi.fn();
  render(<App><Editor name="note" onClose={onClose} /></App>);
  edit("note");
  await goBack();
  await answer("note", "Discard changes");
  expect(onClose).toHaveBeenCalledOnce();
  expect(routed.mock.calls).toEqual([["/library"]]);
  expect(window.location.pathname).toBe("/library");
  expect(reloadAsks()).toBe(false);
});

test("an editor without changes leaves the history alone and lets Back through", async () => {
  const entries = window.history.length;
  render(<App><Editor name="note" /></App>);
  edit("note");
  edit("note", "");
  expect(window.history.length).toBe(entries);
  await goBack();
  expect(routed.mock.calls).toEqual([["/library"]]);
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("a reload or closed tab asks only while there are unsaved changes", () => {
  const { unmount } = render(<App><Editor name="note" /></App>);
  expect(reloadAsks()).toBe(false);
  edit("note");
  expect(reloadAsks()).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Save note" }));
  expect(reloadAsks()).toBe(false);
  edit("note", "Typed again");
  expect(reloadAsks()).toBe(true);
  unmount();
  expect(reloadAsks()).toBe(false);
});

test("with two edited editors, Back asks about each and leaves only when both are discarded", async () => {
  render(<App><Editor name="note" /><Editor name="capture" /></App>);
  edit("note");
  edit("capture");
  await goBack();
  expect(screen.queryByRole("dialog", { name: "Discard note?" })).toBeNull();
  await answer("capture", "Discard changes");
  expect(routed).not.toHaveBeenCalled();
  await answer("note", "Keep editing");
  expect(screen.getByLabelText("note text")).toHaveValue("Typed");
  expect(window.location.pathname).toBe("/items/one");
  expect(reloadAsks()).toBe(true);
  await goBack();
  await answer("note", "Discard changes");
  expect(routed.mock.calls).toEqual([["/library"]]);
});

test("Back waits for an editor that is saving instead of offering to discard it", async () => {
  const { rerender } = render(<App><Editor name="note" busy /></App>);
  edit("note");
  await goBack();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(window.location.pathname).toBe("/items/one");
  expect(routed).not.toHaveBeenCalled();
  rerender(<App><Editor name="note" /></App>);
  await goBack();
  expect(await screen.findByRole("dialog", { name: "Discard note?" })).toBeVisible();
});

test("a save that ends while the question is open closes it for good", async () => {
  render(<App><Editor name="note" /></App>);
  edit("note");
  await goBack();
  await screen.findByRole("dialog", { name: "Discard note?" });
  fireEvent.click(screen.getByText("Save note"));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  edit("note", "Typed again");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(window.location.pathname).toBe("/items/one");
});

test("a trip back that arrives but never reports it still lets Discard leave", async () => {
  useStalledNavigationApi();
  render(<App><Editor name="note" /></App>);
  edit("note");
  await goBack();
  await answer("note", "Discard changes");
  expect(routed.mock.calls).toEqual([["/library"]]);
  expect(window.location.pathname).toBe("/library");
});

test("a trip back that arrives but never reports it doesn't swallow a later Back or Forward", async () => {
  useStalledNavigationApi();
  render(<App><Editor name="note" /></App>);
  edit("note");
  await goBack();
  await answer("note", "Keep editing");
  fireEvent.click(screen.getByRole("button", { name: "Save note" }));
  await goBack();
  await act(async () => {
    window.history.forward();
    await new Promise((resolve) => window.setTimeout(resolve, 30));
  });
  expect(routed.mock.calls).toEqual([["/library"], ["/items/one"]]);
});
