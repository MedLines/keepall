import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { useShellPanel } from "./use-shell-panel";

const PANEL_KEY = "keepall-shell-panel-open";
let phone = false;
const listeners = new Set<() => void>();

function setPhone(next: boolean) {
  phone = next;
  act(() => listeners.forEach(listener => listener()));
}

beforeEach(() => {
  phone = false;
  listeners.clear();
  localStorage.clear();
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() { return phone; },
    media: query,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test("an open desktop sidebar does not open the phone drawer", () => {
  const { result } = renderHook(() => useShellPanel());
  act(() => result.current.onPanelOpenChange(true));
  expect(result.current.panelOpen).toBe(true);
  setPhone(true);
  expect(result.current.panelOpen).toBe(false);
});

test("the phone drawer never changes the saved desktop sidebar", () => {
  const { result } = renderHook(() => useShellPanel());
  setPhone(true);
  act(() => result.current.onPanelOpenChange(true));
  expect(result.current.panelOpen).toBe(true);
  act(() => result.current.onPanelOpenChange(false));
  expect(localStorage.getItem(PANEL_KEY)).toBeNull();
  setPhone(false);
  expect(result.current.panelOpen).toBe(true);
});

test("a drawer left open closes when the layout switches and stays closed on return", () => {
  localStorage.setItem(PANEL_KEY, "closed");
  const { result } = renderHook(() => useShellPanel());
  setPhone(true);
  act(() => result.current.onPanelOpenChange(true));
  setPhone(false);
  expect(result.current.panelOpen).toBe(false);
  setPhone(true);
  expect(result.current.panelOpen).toBe(false);
});

test("desktop changes are saved", () => {
  const { result } = renderHook(() => useShellPanel());
  act(() => result.current.onPanelOpenChange(false));
  expect(localStorage.getItem(PANEL_KEY)).toBe("closed");
  expect(result.current.panelOpen).toBe(false);
});
