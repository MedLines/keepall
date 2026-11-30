import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, test, vi } from "vitest";
import { chromeI18n } from "./extension-test-i18n";

const workerSource = readFileSync("extension/worker.js", "utf8");
const ORIGIN = "https://www.keepall.app";

type Listener = (...args: unknown[]) => unknown;

function worker({ stored = {}, offscreenOpen = false, hasAccess = true, alarmScheduled = false }: {
  stored?: Record<string, unknown>;
  offscreenOpen?: boolean;
  hasAccess?: boolean;
  alarmScheduled?: boolean;
} = {}) {
  const listeners: Record<string, Listener> = {};
  const on = (name: string) => ({ addListener: vi.fn((listener: Listener) => { listeners[name] = listener; }) });
  const state = { offscreenOpen };
  const chrome = {
    i18n: chromeI18n(),
    storage: {
      local: {
        setAccessLevel: vi.fn(async () => {}),
        get: vi.fn(async (key: string) => (key in stored ? { [key]: stored[key] } : {})),
        set: vi.fn(async () => {}), remove: vi.fn(async () => {}),
      },
      session: { get: vi.fn(async () => ({})), set: vi.fn(async () => {}) },
      onChanged: on("storage"),
    },
    alarms: {
      create: vi.fn(),
      get: vi.fn(async (name: string) => (alarmScheduled && name === "pending-cleanup" ? { name, periodInMinutes: 1 } : undefined)),
      onAlarm: on("alarm"),
    },
    runtime: {
      onInstalled: on("installed"), onStartup: on("startup"), onMessageExternal: on("external"), onMessage: on("message"),
      getURL: (path: string) => `chrome-extension://test/${path}`,
      getContexts: vi.fn(async () => (state.offscreenOpen ? [{}] : [])),
      sendMessage: vi.fn<(message: unknown) => Promise<unknown>>(async () => ({ ok: true })),
    },
    offscreen: {
      createDocument: vi.fn(async () => {
        if (state.offscreenOpen) throw new Error("Only a single offscreen document may be created.");
        state.offscreenOpen = true;
      }),
    },
    contextMenus: { onClicked: on("menu"), removeAll: vi.fn(), create: vi.fn() },
    permissions: { contains: vi.fn(async () => hasAccess) },
    tabs: { query: vi.fn(async () => []), onUpdated: on("tabUpdated"), onRemoved: on("tabRemoved") },
    action: { onClicked: on("action") },
    commands: { getAll: vi.fn(async () => []), onCommand: on("command") },
  };
  const context: Record<string, unknown> = { chrome, crypto, URL, setTimeout, clearTimeout, btoa, fetch: vi.fn() };
  runInNewContext(workerSource, context);
  const hostMessages = () => chrome.runtime.sendMessage.mock.calls
    .map(([message]) => message as { type?: string; origin?: string })
    .filter((message) => message.type === "agent-host");
  const checkLibraryConnection = context.checkLibraryConnection as () => Promise<unknown>;
  return { chrome, listeners, hostMessages, checkLibraryConnection };
}

test.each([
  { alarmScheduled: false, created: 1 },
  { alarmScheduled: true, created: 0 },
])("a worker restart keeps the minute alarm's schedule (scheduled: $alarmScheduled)", async ({ alarmScheduled, created }) => {
  // Re-creating an alarm restarts its countdown, so a worker woken more often than once a minute would starve it.
  const { chrome } = worker({ alarmScheduled });
  await flush();
  expect(chrome.alarms.create).toHaveBeenCalledTimes(created);
});

async function flush() {
  for (let i = 0; i < 20; i++) await new Promise((resolve) => setTimeout(resolve, 0));
}

test("installing, updating or reloading starts the agent bridge when an agent is paired", async () => {
  const { chrome, listeners, hostMessages } = worker({ stored: { agentHost: true, origin: ORIGIN } });
  listeners.installed({ reason: "update" });
  await flush();
  expect(chrome.offscreen.createDocument).toHaveBeenCalledTimes(1);
  expect(hostMessages()).toEqual([expect.objectContaining({ target: "offscreen", type: "agent-host", origin: ORIGIN })]);
});

test.each([{ agentHost: false }, {}])("installing does nothing for agents when none is paired (%o)", async (stored) => {
  const { chrome, listeners, hostMessages } = worker({ stored });
  listeners.installed({ reason: "install" });
  await flush();
  expect(chrome.offscreen.createDocument).not.toHaveBeenCalled();
  expect(hostMessages()).toEqual([]);
});

test("the minute alarm restores a missing bridge", async () => {
  const { chrome, listeners, hostMessages } = worker({ stored: { agentHost: true } });
  listeners.alarm({ name: "pending-cleanup" });
  await flush();
  expect(chrome.offscreen.createDocument).toHaveBeenCalledTimes(1);
  expect(hostMessages()).toHaveLength(1);
});

test("the minute alarm reuses an open offscreen document", async () => {
  const { chrome, listeners, hostMessages } = worker({ stored: { agentHost: true }, offscreenOpen: true });
  listeners.alarm({ name: "pending-cleanup" });
  await flush();
  expect(chrome.offscreen.createDocument).not.toHaveBeenCalled();
  // The offscreen page keeps the loaded frame for the same origin, so this only confirms it.
  expect(hostMessages()).toHaveLength(1);
});

test("starting the bridge alongside other library work creates one offscreen document", async () => {
  const { chrome, listeners, hostMessages, checkLibraryConnection } = worker({ stored: { agentHost: true } });
  void checkLibraryConnection();
  listeners.installed({ reason: "update" });
  listeners.alarm({ name: "pending-cleanup" });
  listeners.startup();
  await flush();
  expect(chrome.offscreen.createDocument).toHaveBeenCalledTimes(1);
  expect(hostMessages()).toHaveLength(3);
});

test("a missing library permission or an unreachable bridge is swallowed", async () => {
  const unhandled = vi.fn();
  process.on("unhandledRejection", unhandled);
  try {
    const denied = worker({ stored: { agentHost: true }, hasAccess: false });
    denied.listeners.installed({ reason: "update" });
    denied.listeners.alarm({ name: "pending-cleanup" });
    await flush();
    expect(denied.chrome.offscreen.createDocument).not.toHaveBeenCalled();

    const unreachable = worker({ stored: { agentHost: true } });
    unreachable.chrome.runtime.sendMessage.mockRejectedValue(new Error("Could not establish connection."));
    unreachable.listeners.alarm({ name: "pending-cleanup" });
    await flush();

    const broken = worker({ stored: { agentHost: true } });
    broken.chrome.storage.local.get.mockRejectedValue(new Error("Storage unavailable"));
    broken.listeners.startup();
    await flush();
    expect(unhandled).not.toHaveBeenCalled();
  } finally {
    process.off("unhandledRejection", unhandled);
  }
});
