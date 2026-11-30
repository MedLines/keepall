import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { afterEach, expect, test, vi } from "vitest";
import { chromeI18n, extensionCatalogue, type ExtensionCatalogue } from "./extension-test-i18n";

const workerSource = readFileSync("extension/worker.js", "utf8");
const offscreenSource = readFileSync("extension/offscreen.js", "utf8");
afterEach(() => { vi.useRealTimers(); });
// The worker sends the offscreen document the text it may show (offscreen documents have no chrome.i18n).
const interfaceText = Object.fromEntries(Object.entries(extensionCatalogue()).filter(([key]) => key.startsWith("offscreen")).map(([key, { message }]) => [key, message]));

const ORIGIN = "https://www.keepall.app";

type Listener = (message: object, sender: object, reply: (result: unknown) => void) => unknown;
type WorkerApi = {
  requireLibraryAccess: (origin: string) => Promise<void>;
  saveImage: (tab: object, srcUrl: string, context?: object) => Promise<void>;
  showAgentReview: (items: number, agentName: string | null) => Promise<void>;
};

function worker({ request = true, contains = true, messages = {} as ExtensionCatalogue } = {}) {
  const listeners: Listener[] = [];
  const chrome = {
    i18n: chromeI18n({ messages }),
    storage: { local: { setAccessLevel: vi.fn(async () => {}), get: vi.fn(async () => ({})) }, session: { get: vi.fn(async () => ({})), set: vi.fn(async () => {}) }, onChanged: { addListener: vi.fn() } },
    alarms: { create: vi.fn(), get: vi.fn(async () => undefined), onAlarm: { addListener: vi.fn() } },
    runtime: { onInstalled: { addListener: vi.fn() }, onStartup: { addListener: vi.fn() }, onMessageExternal: { addListener: vi.fn() }, onMessage: { addListener: (fn: Listener) => { listeners.push(fn); } }, getURL: (path: string) => `chrome-extension://test/${path}`, getContexts: vi.fn(async () => [{}]), sendMessage: vi.fn() },
    contextMenus: { onClicked: { addListener: vi.fn() }, update: vi.fn(async () => {}) },
    permissions: { contains: vi.fn(async () => contains), request: vi.fn(async () => request) },
    tabs: { create: vi.fn(async () => ({})), sendMessage: vi.fn(async () => undefined), query: vi.fn(async () => []), onUpdated: { addListener: vi.fn() }, onRemoved: { addListener: vi.fn() } },
    scripting: { executeScript: vi.fn(async () => {}) },
    action: { onClicked: { addListener: vi.fn() }, setBadgeText: vi.fn(async () => {}), setBadgeBackgroundColor: vi.fn(async () => {}), setTitle: vi.fn(async () => {}) },
    commands: { getAll: vi.fn(async () => []), onCommand: { addListener: vi.fn() } },
  };
  const context = { chrome, crypto, URL, setTimeout, clearTimeout, btoa } as Record<string, unknown>;
  runInNewContext(workerSource, context);
  const send = (message: object, sender: object) => new Promise<unknown>((resolve) => {
    const handled = listeners.some((listener) => listener(message, sender, resolve) === true);
    if (!handled) resolve(undefined);
  });
  return { chrome, api: context as unknown as WorkerApi, send };
}

test("offscreen tells the person how to recover when the bridge never loads", async () => {
  vi.useFakeTimers();
  let listener!: Listener;
  const frame = { contentWindow: { postMessage: vi.fn() }, remove: vi.fn(), src: "", hidden: false };
  const chrome = { runtime: { id: "test", onMessage: { addListener: (fn: Listener) => { listener = fn; } } } };
  runInNewContext(offscreenSource, { chrome, window: { addEventListener: vi.fn() }, document: { createElement: () => frame, body: { append: vi.fn() } }, crypto, atob, Uint8Array, setTimeout, clearTimeout });
  const reply = new Promise<Record<string, unknown>>((resolve) => {
    listener({ target: "offscreen", type: "capture", origin: ORIGIN, interfaceText, payload: { captureId: "c1", url: "https://example.com", title: "x" } }, { id: "test" }, (result) => resolve(result as Record<string, unknown>));
  });
  await vi.advanceTimersByTimeAsync(15_000);
  await expect(reply).resolves.toMatchObject({ error: expect.stringContaining("Could not reach Keepall") });
});

test("missing library access points to settings", async () => {
  const { api } = worker({ contains: false });
  await expect(api.requireLibraryAccess(ORIGIN)).rejects.toThrow("lost access to your library");
});

test("open-options opens the requested settings tab only for page senders", async () => {
  const { chrome, send } = worker();
  await expect(send({ type: "open-options", section: "general" }, {})).resolves.toBeUndefined();
  await expect(send({ type: "open-options", section: "elsewhere" }, { tab: { id: 1 } })).resolves.toBeUndefined();
  expect(chrome.tabs.create).not.toHaveBeenCalled();
  await expect(send({ type: "open-options", section: "general" }, { tab: { id: 1 } })).resolves.toEqual({ success: true });
  expect(chrome.tabs.create).toHaveBeenCalledWith({ url: "chrome-extension://test/options.html#general" });
});

test("a denied image host is named and the notice offers the images settings", async () => {
  const { chrome, api } = worker({ request: false });
  await api.saveImage({ id: 1, url: "https://studio.example/work" }, "https://cdn.example/pic.png");
  expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(1, expect.objectContaining({
    type: "toast-feedback",
    success: false,
    message: expect.stringContaining("cdn.example"),
    actions: { settings: "images" },
  }));
});

test("a translated permission notice still offers the images settings", async () => {
  const { chrome, api } = worker({ request: false, messages: {
    workerImageHostPermission: { message: "Autorisez $HOST$ pour enregistrer cette image.", placeholders: { host: { content: "$1" } } },
  } });
  await api.saveImage({ id: 1, url: "https://studio.example/work" }, "https://cdn.example/pic.png");
  expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(1, expect.objectContaining({
    message: "Autorisez cdn.example pour enregistrer cette image.",
    actions: { settings: "images" },
  }));
});

test("the toolbar names the agent and counts the items it suggested changes to", async () => {
  const { chrome, api } = worker();
  await api.showAgentReview(1, "Claude");
  expect(chrome.action.setTitle).toHaveBeenLastCalledWith({ title: "Save page to Keepall. Claude suggested changes to 1 item." });
  await api.showAgentReview(3, null);
  expect(chrome.action.setTitle).toHaveBeenLastCalledWith({ title: "Save page to Keepall. An agent suggested changes to 3 items." });
  expect(chrome.contextMenus.update).toHaveBeenLastCalledWith("review-agent-changes", { visible: true, title: "Review agent changes (3)" });
  await api.showAgentReview(0, null);
  expect(chrome.action.setTitle).toHaveBeenLastCalledWith({ title: "Save page to Keepall" });
  expect(chrome.contextMenus.update).toHaveBeenLastCalledWith("review-agent-changes", { visible: false, title: "Review agent changes" });
});
