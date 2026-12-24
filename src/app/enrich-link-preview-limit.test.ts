import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { buildLink, type LinkItem } from "@/domain/link";
import { PREVIEW_ENRICH_CONCURRENCY, PREVIEW_ENRICH_WELCOME_BATCH_SIZE } from "@/domain/preview-enrich";
import { deleteKeepallDatabase, getDb } from "@/persistence/db";
import { createRateLimiter } from "@/server/rate-limit";
import { enrichLinkPreview } from "./enrich-link-preview";
import { resetPreviewEnrichCoordinatorForTests, startPreviewWelcomeBatch } from "./preview-enrich-coordinator";

/* The import queue and storage are real; the two routes are stood in for by the server's own limiter. */
const WINDOW_MS = 60_000;
const realSetTimeout = globalThis.setTimeout;
let answers: number[];
let clock = 0;

function serveWithLimit(limit: number, retryAfter = (seconds: number): Record<string, string> => ({ "Retry-After": String(seconds) })) {
  const limiters: Record<string, ReturnType<typeof createRateLimiter>> = {
    "/api/preview": createRateLimiter({ limit, windowMs: WINDOW_MS }),
    "/api/preview-image": createRateLimiter({ limit, windowMs: WINDOW_MS }),
  };
  vi.stubGlobal("fetch", vi.fn(async (path: string, init: RequestInit) => {
    init.signal?.throwIfAborted();
    const wait = limiters[path]!.take("one-network");
    answers.push(wait ? 429 : 200);
    if (wait) return new Response(null, { status: 429, headers: retryAfter(wait) });
    return path === "/api/preview"
      ? Response.json({ title: "Fetched", description: "Text", imageUrl: "https://site.example/a.png" })
      : new Response(new Uint8Array([1, 2, 3]), { headers: { "Content-Type": "image/webp" } });
  }));
}

async function addLinks(count: number) {
  const links = Array.from({ length: count }, (_, index) => buildLink({ url: `https://site-${index}.example/` }, { id: `l${index}`, now: Date.now() }));
  await getDb().items.bulkPut(links);
  return links.map(link => link.id);
}
const stored = async () => await getDb().items.toArray() as LinkItem[];

/** Storage works in real time. Let the queue go quiet before the clock moves, or virtual time runs ahead of it. */
async function untilQuiet() {
  let seen = -1;
  while (seen !== answers.length) {
    seen = answers.length;
    await new Promise(resolve => realSetTimeout(resolve, 50));
  }
}

beforeEach(async () => {
  answers = [];
  await deleteKeepallDatabase();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date", "performance"] });
  // The pause is shared by the whole page, so each test's clock starts after the last one's.
  await vi.advanceTimersByTimeAsync(clock);
  resetPreviewEnrichCoordinatorForTests();
});
afterEach(async () => {
  resetPreviewEnrichCoordinatorForTests();
  await vi.advanceTimersByTimeAsync(2 * WINDOW_MS);
  clock = performance.now();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("an import far over the limit waits, finishes, and marks no link as failed", { timeout: 60_000 }, async () => {
  const limit = 50;
  serveWithLimit(limit);
  await startPreviewWelcomeBatch(await addLinks(PREVIEW_ENRICH_WELCOME_BATCH_SIZE));

  let links = await stored();
  for (let minute = 0; minute < 30 && !links.every(link => link.previewAssetId); minute += 1) {
    await untilQuiet();
    await vi.advanceTimersByTimeAsync(WINDOW_MS);
    links = await stored();
    expect(links.filter(link => link.previewStatus === "failed" || link.previewRetry === "none")).toEqual([]);
  }

  expect(links).toHaveLength(PREVIEW_ENRICH_WELCOME_BATCH_SIZE);
  expect(links.every(link => link.previewStatus === "ready" && link.previewTitle === "Fetched" && link.previewAssetId && link.previewRetry === null)).toBe(true);
  // The queue stops at a refusal instead of running the other links into it.
  const windows = PREVIEW_ENRICH_WELCOME_BATCH_SIZE / limit;
  const refusals = answers.filter(status => status === 429).length;
  expect(refusals).toBeGreaterThan(0);
  expect(refusals).toBeLessThanOrEqual(windows * PREVIEW_ENRICH_CONCURRENCY * 2);
});

test("asks again when Retry-After says, not before", async () => {
  serveWithLimit(1);
  await addLinks(2);
  await enrichLinkPreview("l0", "https://site-0.example/");
  await vi.advanceTimersByTimeAsync(20_000);
  const second = enrichLinkPreview("l1", "https://site-1.example/");
  await untilQuiet();
  expect(answers).toEqual([200, 200, 429]);
  await vi.advanceTimersByTimeAsync(39_000);
  expect(answers).toHaveLength(3);
  await vi.advanceTimersByTimeAsync(1_000);
  await second;
  expect(answers).toEqual([200, 200, 429, 200, 200]);
});

test("waits a minute when a 429 has no usable Retry-After, as a firewall may send", async () => {
  serveWithLimit(1, () => ({ "Retry-After": "soon" }));
  await addLinks(2);
  await enrichLinkPreview("l0", "https://site-0.example/");
  const second = enrichLinkPreview("l1", "https://site-1.example/");
  await untilQuiet();
  expect(answers).toHaveLength(3);
  await vi.advanceTimersByTimeAsync(59_000);
  expect(answers).toHaveLength(3);
  await vi.advanceTimersByTimeAsync(1_000);
  await second;
  expect((await stored()).every(link => link.previewStatus === "ready")).toBe(true);
});

test("waits two minutes at most, however long a Retry-After is", async () => {
  serveWithLimit(1, () => ({ "Retry-After": "86400" }));
  await addLinks(2);
  await enrichLinkPreview("l0", "https://site-0.example/");
  const second = enrichLinkPreview("l1", "https://site-1.example/");
  await untilQuiet();
  await vi.advanceTimersByTimeAsync(119_000);
  expect(answers).toHaveLength(3);
  await vi.advanceTimersByTimeAsync(1_000);
  await second;
  expect((await stored()).every(link => link.previewStatus === "ready")).toBe(true);
});

test("a link stopped while it waits its turn is left as it was", async () => {
  serveWithLimit(1);
  await addLinks(3);
  await enrichLinkPreview("l0", "https://site-0.example/");
  void enrichLinkPreview("l1", "https://site-1.example/");
  await untilQuiet();
  expect(answers).toHaveLength(3);
  const controller = new AbortController();
  const waiting = enrichLinkPreview("l2", "https://site-2.example/", { signal: controller.signal });
  controller.abort();
  await waiting;
  expect((await stored()).find(link => link.id === "l2")).toMatchObject({ previewStatus: "idle", previewRetry: null });
  expect(answers).toHaveLength(3);
});
