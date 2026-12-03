import "@testing-library/jest-dom/vitest";
import { cleanup, configure, getConfig } from "@testing-library/react";
import "fake-indexeddb/auto";
import { useSyncExternalStore } from "react";
import { afterEach, beforeEach, vi } from "vitest";
import { deleteKeepallDatabase } from "@/persistence/db";

configure(({ getElementError }) => ({
  // findBy* and waitFor hit the 1s default when the suite runs in parallel. Off CI the machine is shared: the
  // longest wait measured at a load average of about 50 was 2.4 s, so local runs allow 6 s (see vitest.config.mts).
  asyncUtilTimeout: process.env.CI ? 3000 : 6000,
  // A failed query prints the whole document. findBy* and waitFor retry on every DOM change and throw that
  // error away each time; skipping the print in retries cut the library test files' CPU time by 26-36%. The
  // error a timeout reports still prints the document, because waitFor rebuilds it outside the retries.
  getElementError(message, container) {
    // Only a message-bearing call is skipped: "found multiple" errors list their matches through
    // getElementError(null, element), which is cheap and must keep printing them.
    if (message != null && (getConfig() as { _disableExpensiveErrorDiagnostics?: boolean })._disableExpensiveErrorDiagnostics) {
      const error = new Error(message ?? "");
      error.name = "TestingLibraryElementError";
      return error;
    }
    return getElementError(message, container);
  },
}));

type NavStore = {
  pathname: string;
  params: URLSearchParams;
  listeners: Set<() => void>;
};

const navStore: NavStore = {
  pathname: "/",
  params: new URLSearchParams(),
  listeners: new Set(),
};

function subscribe(listener: () => void) {
  navStore.listeners.add(listener);
  return () => {
    navStore.listeners.delete(listener);
  };
}

function emit() {
  for (const listener of navStore.listeners) {
    listener();
  }
}

export const mockNavigation = {
  get pathname() {
    return navStore.pathname;
  },
  get searchParams() {
    return navStore.params;
  },
  replace: vi.fn((href: string) => {
    const queryIndex = href.indexOf("?");
    navStore.params =
      queryIndex >= 0
        ? new URLSearchParams(href.slice(queryIndex + 1))
        : new URLSearchParams();
    emit();
  }),
  push: vi.fn((href: string) => {
    const queryIndex = href.indexOf("?");
    navStore.params =
      queryIndex >= 0
        ? new URLSearchParams(href.slice(queryIndex + 1))
        : new URLSearchParams();
    emit();
  }),
};

vi.mock("next/navigation", () => ({
  usePathname: () =>
    useSyncExternalStore(
      subscribe,
      () => navStore.pathname,
      () => navStore.pathname,
    ),
  useSearchParams: () =>
    useSyncExternalStore(
      subscribe,
      () => navStore.params,
      () => navStore.params,
    ),
  useRouter: () => ({
    replace: mockNavigation.replace,
    push: mockNavigation.push,
    prefetch: vi.fn(),
  }),
}));

if (typeof HTMLDialogElement !== "undefined") {
  const proto = HTMLDialogElement.prototype;

  if (typeof proto.showModal !== "function") {
    proto.showModal = function showModal() {
      this.setAttribute("open", "");
    };
  }

  if (typeof proto.close !== "function") {
    proto.close = function close() {
      this.removeAttribute("open");
    };
  }
}

if (typeof URL.createObjectURL !== "function") {
  URL.createObjectURL = vi.fn(() => "blob:vitest-mock");
}

if (typeof URL.revokeObjectURL !== "function") {
  URL.revokeObjectURL = vi.fn();
}

// jsdom has no Web Animations API; Base UI checks it when scroll content resizes.
if (typeof Element.prototype.getAnimations !== "function") {
  Element.prototype.getAnimations = () => [];
}

if (typeof window.matchMedia !== "function") {
  window.matchMedia = (query: string) => ({
    matches: query.includes("prefers-reduced-motion"),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  });
}

beforeEach(async () => {
  navStore.pathname = "/";
  navStore.params = new URLSearchParams();
  navStore.listeners.clear();
  mockNavigation.replace.mockReset();
  mockNavigation.replace.mockImplementation((href: string) => {
    const queryIndex = href.indexOf("?");
    navStore.params =
      queryIndex >= 0
        ? new URLSearchParams(href.slice(queryIndex + 1))
        : new URLSearchParams();
    emit();
  });
  mockNavigation.push.mockReset();
  mockNavigation.push.mockImplementation((href: string) => {
    const queryIndex = href.indexOf("?");
    navStore.params =
      queryIndex >= 0
        ? new URLSearchParams(href.slice(queryIndex + 1))
        : new URLSearchParams();
    emit();
  });
  await deleteKeepallDatabase();
});

afterEach(() => {
  cleanup();
});
