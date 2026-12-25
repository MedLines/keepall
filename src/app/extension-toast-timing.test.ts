import { afterEach, expect, test, vi } from "vitest";
import { runWorker, workerChrome } from "./extension-test-worker";

afterEach(() => { vi.useRealTimers(); });

type WorkerApi = {
  showFeedback: (tabId: number, message: string, success: boolean, source?: string) => Promise<void>;
  screenshotAfterSave: (tabId: number, savedMessage: string, actions: object | undefined) => Promise<{ message: string; success: boolean }>;
};

function worker() {
  vi.useFakeTimers();
  const chrome = workerChrome({ action: { setBadgeText: vi.fn(async (_details: { tabId?: number; text: string | null }) => {}) } });
  return { chrome, api: runWorker<WorkerApi>(chrome) };
}

// A tab's save badge clears to null, which falls back to the global badge (agent changes waiting, if any).
const clears = (chrome: ReturnType<typeof worker>["chrome"]) =>
  chrome.action.setBadgeText.mock.calls.filter(([arg]) => arg.text === null);

test("a newer save keeps its badge for a full 5 seconds", async () => {
  const { api, chrome } = worker();
  await api.showFeedback(1, "First", true, "badge");
  await vi.advanceTimersByTimeAsync(1000);
  await api.showFeedback(1, "Second", true, "badge");
  await vi.advanceTimersByTimeAsync(4500);
  expect(clears(chrome)).toHaveLength(0);
  await vi.advanceTimersByTimeAsync(600);
  expect(clears(chrome)).toHaveLength(1);
});

test("a failure keeps its badge for 15 seconds", async () => {
  const { api, chrome } = worker();
  await api.showFeedback(1, "Could not save", false, "badge");
  await vi.advanceTimersByTimeAsync(14_000);
  expect(clears(chrome)).toHaveLength(0);
  await vi.advanceTimersByTimeAsync(1500);
  expect(clears(chrome)).toHaveLength(1);
});

test("a failed screenshot after a save is reported as a failure", async () => {
  const { api } = worker();
  expect(await api.screenshotAfterSave(1, "Link saved to Keepall", { canScreenshot: false })).toEqual({
    message: "Link saved to Keepall. Screenshot failed: Update Keepall to save screenshots.", success: false,
  });
  api.saveScreenshot = vi.fn(async () => ({ success: true, count: 1, limit: 8 }));
  expect(await api.screenshotAfterSave(1, "Link saved to Keepall", { canScreenshot: true })).toEqual({ message: "Page and screenshot saved", success: true });
});
