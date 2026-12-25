import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { vi } from "vitest";
import { chromeI18n, extensionCatalogue } from "./extension-test-i18n";

// Runs extension/worker.js in tests against a fake `chrome`. When the worker starts to use another chrome API, add it
// to `defaults` here and every test has it. A test passes `workerChrome` only the parts it needs to behave differently.

const workerSource = readFileSync("extension/worker.js", "utf8");

type Listener = (...args: unknown[]) => unknown;
type Fake = (...args: never[]) => unknown;
/** `B` over `A`: objects merge key by key, functions and mocks are replaced. */
type Merge<A, B> = B extends Fake ? B : A extends object ? B extends object ? {
  [K in keyof A | keyof B]: K extends keyof B ? K extends keyof A ? Merge<A[K], B[K]> : B[K] : K extends keyof A ? A[K] : never;
} : B : B;

const event = () => ({ addListener: vi.fn<(listener: Listener) => void>() });
const resolves = () => vi.fn(async (..._args: unknown[]): Promise<unknown> => undefined);
const storageArea = () => ({ get: vi.fn(async (..._args: unknown[]): Promise<Record<string, unknown>> => ({})), set: resolves(), remove: resolves() });

const defaults = () => ({
  i18n: chromeI18n(),
  storage: { local: { ...storageArea(), setAccessLevel: resolves() }, session: storageArea(), onChanged: event() },
  alarms: { create: vi.fn(), get: resolves(), onAlarm: event() },
  runtime: {
    id: "test", onInstalled: event(), onStartup: event(), onMessageExternal: event(), onMessage: event(),
    getURL: (path: string) => `chrome-extension://test/${path}`,
    // An offscreen document is already open, so nothing has to create one.
    getContexts: vi.fn(async (): Promise<object[]> => [{}]),
    sendMessage: resolves(),
  },
  contextMenus: { onClicked: event(), removeAll: vi.fn(), create: vi.fn(), update: resolves() },
  permissions: { contains: vi.fn(async () => true), request: vi.fn(async () => true) },
  tabs: {
    query: vi.fn(async (): Promise<object[]> => []), get: resolves(), create: resolves(), update: resolves(), sendMessage: resolves(),
    captureVisibleTab: resolves(),
    onUpdated: event(), onRemoved: event(),
  },
  windows: { update: resolves() },
  offscreen: { createDocument: resolves() },
  scripting: { executeScript: resolves() },
  action: { onClicked: event(), setBadgeText: resolves(), setBadgeBackgroundColor: resolves(), setTitle: resolves() },
  commands: { getAll: vi.fn(async (): Promise<object[]> => []), onCommand: event() },
});

function merge(base: Record<string, unknown>, changes: Record<string, unknown>, path = "chrome"): Record<string, unknown> {
  const merged = { ...base };
  for (const [key, value] of Object.entries(changes)) {
    // A misspelled name would leave the default in place, and the test could pass for the wrong reason.
    if (!(key in base)) throw new Error(`${path}.${key} is not in the fake chrome. Check the name, or add it to the defaults.`);
    const current = merged[key];
    merged[key] = value && current && typeof value === "object" && typeof current === "object"
      ? merge(current as Record<string, unknown>, value as Record<string, unknown>, `${path}.${key}`)
      : value;
  }
  return merged;
}

/** The default fake `chrome`, with a test's own parts merged over it. */
export function workerChrome<Changes extends object>(changes: Changes) {
  return merge(defaults(), changes as Record<string, unknown>) as Merge<ReturnType<typeof defaults>, Changes>;
}

/**
 * Runs the worker and returns its global scope, which holds the worker's own functions. Install fake timers before this
 * call: the worker gets the `setTimeout` of the moment.
 */
export function runWorker<Api = Record<string, unknown>>(chrome: object, globals: Record<string, unknown> = {}) {
  const context: Record<string, unknown> = { chrome, crypto, URL, setTimeout, clearTimeout, btoa, fetch: vi.fn(), ...globals };
  runInNewContext(workerSource, context);
  return context as Api & Record<string, unknown>;
}

/** The listener the worker added to a fake event. */
export function listenerOf(added: ReturnType<typeof event>): Listener {
  const listener = added.addListener.mock.calls[0]?.[0];
  if (!listener) throw new Error("The worker added no listener to this event.");
  return listener;
}

/** The text the worker sends the offscreen document, which has no chrome.i18n. */
export const offscreenInterfaceText = () => Object.fromEntries(
  Object.entries(extensionCatalogue()).filter(([key]) => key.startsWith("offscreen")).map(([key, { message }]) => [key, message]),
);
