import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { JSDOM } from "jsdom";
import { expect, test, vi } from "vitest";
import { chromeI18n, extensionCatalogue } from "./extension-test-i18n";

const html = readFileSync("extension/options.html", "utf8");
const scripts = ["options-tabs.js", "options.js"].map((file) => readFileSync(`extension/${file}`, "utf8"));
const pending = () => new Promise<never>(() => {});
const listener = () => ({ addListener: vi.fn() });

// Chrome calls that never settle by default, so only the page's synchronous setup runs.
function optionsPage(i18n = chromeI18n(), overrides: Record<string, unknown> = {}) {
  const { window } = new JSDOM(html, { url: "https://extension.example/options.html" });
  const before = window.document.documentElement.outerHTML;
  const chrome = {
    i18n,
    runtime: { id: "test", sendMessage: vi.fn(pending), getContexts: vi.fn(async () => []) },
    storage: { local: { get: vi.fn(pending), set: vi.fn(async () => {}) }, onChanged: listener() },
    commands: { getAll: vi.fn(pending) },
    tabs: { create: vi.fn(pending), onActivated: listener() },
    permissions: { contains: vi.fn(pending), request: vi.fn(pending), onAdded: listener(), onRemoved: listener() },
    offscreen: { closeDocument: vi.fn(async () => {}) },
    ...overrides,
  };
  const context = {
    chrome, window, document: window.document, history: window.history, location: window.location, URL,
    matchMedia: () => ({ matches: false, addEventListener: vi.fn() }),
  };
  for (const source of scripts) runInNewContext(source, context);
  return { document: window.document, before };
}

test("the English page is unchanged by localisation", () => {
  const { document, before } = optionsPage();
  expect(document.documentElement.outerHTML).toBe(before);
});

test("every string on the page comes from the catalogue", () => {
  const bracketed = Object.fromEntries(Object.entries(extensionCatalogue()).map(([key, entry]) =>
    [key, { ...entry, message: key === "languageTag" ? entry.message : `[${entry.message}]` }]));
  const { document } = optionsPage(chromeI18n({ messages: bracketed }));
  const walker = document.createTreeWalker(document.body, 4 /* NodeFilter.SHOW_TEXT */);
  const stray: string[] = [];
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent!.trim();
    const owner = walker.currentNode.parentElement!.closest("[data-i18n], [data-i18n-html]");
    if (text && text !== "keepall" && !owner) stray.push(text);
  }
  for (const element of document.querySelectorAll("[data-i18n], [data-i18n-html]")) {
    expect(element.textContent).toMatch(/^\[[\s\S]*\]$/);
  }
  for (const attribute of ["title", "aria-label", "alt"]) {
    for (const element of document.querySelectorAll(`[${attribute}]`)) {
      const value = element.getAttribute(attribute)!;
      if (value && value !== "Keepall") expect(value, attribute).toMatch(/^\[.*\]$/);
    }
  }
  expect(stray).toEqual([]);
  expect(document.title).toBe("[Capture settings · Keepall]");
});

test("status text reads from the catalogue", async () => {
  const origin = "http://localhost:3001";
  const { document } = optionsPage(chromeI18n(), {
    runtime: { id: "test", sendMessage: vi.fn(async () => ({ success: true, origin })), getContexts: vi.fn(async () => []) },
    storage: { local: { get: vi.fn(async (key: string) => (key === "origin" ? { origin } : {})), set: vi.fn(async () => {}) }, onChanged: listener() },
    commands: { getAll: vi.fn(async () => [{ name: "open-editor", shortcut: "" }]) },
    permissions: { contains: vi.fn(async () => true), request: vi.fn(pending), onAdded: listener(), onRemoved: listener() },
  });
  const text = (selector: string) => document.querySelector(selector)!.textContent;
  await vi.waitFor(() => expect(text("#connection-status")).toBe("Connected to your library."));
  expect(text("#library-destination")).toBe("Local library · http://localhost:3001");
  expect(text("#connection-check")).toBe("Check again");
  expect(text("#shortcut-state")).toBe("No shortcut set");
  expect(text("#image-access-badge")).toBe("Enabled");
  expect(text("#image-access-enable")).toBe("Access to all websites enabled");

  document.querySelector<HTMLInputElement>("#origin")!.value = "http://example.com/";
  document.querySelector("#settings")!.dispatchEvent(new document.defaultView!.Event("submit", { cancelable: true }));
  await vi.waitFor(() => expect(text("#status")).toBe("Enter https://www.keepall.app or a local development address with a port."));
});

test("the page mirrors when Chrome's right-to-left language has a catalogue", () => {
  const arabic = { languageTag: { message: "ar", description: "test" } };
  expect(optionsPage(chromeI18n({ uiLanguage: "ar", messages: arabic })).document.documentElement.dir).toBe("rtl");
  // Without an Arabic catalogue Chrome shows English, which stays left to right.
  expect(optionsPage(chromeI18n({ uiLanguage: "ar" })).document.documentElement.dir).toBe("ltr");
});
