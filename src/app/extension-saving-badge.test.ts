import { expect, test, vi } from "vitest";
import { runWorker, workerChrome } from "./extension-test-worker";

const ORIGIN = "https://www.keepall.app";
const TAB = { id: 1, url: "https://example.com/a", title: "A" };

type Api = {
  saveTab: (tab: object) => Promise<void>;
  saveSelection: (tab: object, info: object) => Promise<void>;
};

function worker() {
  const badges: Array<{ tabId: number; text: string }> = [];
  let resolveSent!: (value: { payload: { captureId: string } }) => void;
  const sent = new Promise<{ payload: { captureId: string } }>((resolve) => { resolveSent = resolve; });
  let finish!: (value: unknown) => void;
  const reply = new Promise((resolve) => { finish = resolve; });
  const chrome = workerChrome({
    storage: { local: { get: vi.fn(async () => ({ origin: ORIGIN })) } },
    runtime: { sendMessage: vi.fn((message: { payload: { captureId: string } }) => { resolveSent(message); return reply; }) },
    tabs: { get: vi.fn(async () => TAB) },
    scripting: { executeScript: vi.fn(async () => [{ result: "Hello" }]) },
    action: { setBadgeText: vi.fn(async (details: { tabId: number; text: string }) => { badges.push(details); }) },
  });
  return { api: runWorker<Api>(chrome), badges, sent, finish };
}

async function flush() {
  for (let i = 0; i < 20; i++) await new Promise((resolve) => setTimeout(resolve, 0));
}

test("a page save shows a saving badge while Keepall is still working, then a check", async () => {
  const { api, badges, sent, finish } = worker();
  const done = api.saveTab(TAB);
  const message = await sent;
  expect(badges[0]).toEqual({ tabId: 1, text: "…" });
  finish({ captureId: message.payload.captureId, itemId: "x", outcome: "created" });
  await done;
  await flush();
  expect(badges.at(-1)).toEqual({ tabId: 1, text: "✓" });
});

test("a text save shows a saving badge while Keepall is still working, then a check", async () => {
  const { api, badges, sent, finish } = worker();
  const done = api.saveSelection(TAB, { menuItemId: "save-to-keepall", selectionText: "Hello", pageUrl: TAB.url });
  const message = await sent;
  expect(badges[0]).toEqual({ tabId: 1, text: "…" });
  finish({ captureId: message.payload.captureId, itemId: "x", outcome: "created" });
  await done;
  await flush();
  expect(badges.at(-1)).toEqual({ tabId: 1, text: "✓" });
});
