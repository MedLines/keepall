// The content security policy (src/app/content-security-policy.ts) over the features it could break. Every test fails
// when the browser reports a blocked resource, so a new feature that needs an allowance fails here first.
import { chromium, expect, test as base, type BrowserContext, type Page } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { pdfFixture } from "../test-support/pdf-fixture";

const origin = `http://localhost:${process.env.KEEPALL_E2E_PORT ?? "3100"}`;

/** Collects policy violations from every page, frame and worker of a context. */
async function collectViolations(context: BrowserContext): Promise<string[]> {
  const violations: string[] = [];
  await context.exposeBinding("reportPolicyViolation", (_source, violation: string) => { violations.push(violation); });
  await context.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      (window as unknown as { reportPolicyViolation(text: string): void }).reportPolicyViolation(`${event.effectiveDirective} blocked ${event.blockedURI} on ${location.href}`);
    });
  });
  context.on("console", (message) => {
    if (/content security policy/i.test(message.text())) violations.push(message.text());
  });
  return violations;
}

const test = base.extend<{ violations: string[] }>({
  violations: [async ({ context }, use) => {
    const violations = await collectViolations(context);
    await use(violations);
    expect(violations).toEqual([]);
  }, { auto: true }],
});

// Full Chromium: the headless shell has no PDF viewer, which a pending PDF needs.
test.use({ channel: "chromium", serviceWorkers: "block" });
// These walk through many screens and start WebAssembly engines.
test.describe.configure({ timeout: 120_000 });

async function openLibrary(page: Page) {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
}

/** Opens the save dialog, adds files, a text or both, and saves. */
async function save(page: Page, { text, files }: { text?: string; files?: { name: string; mimeType: string; buffer: Buffer } | string }) {
  await page.keyboard.press("Alt+k");
  const drawer = page.getByRole("dialog", { name: "Save to Keepall", exact: true });
  await expect(drawer).toBeVisible();
  if (files) await drawer.locator("input[data-capture-files]").setInputFiles(files);
  if (text) await drawer.getByRole("textbox").first().fill(text);
  await drawer.getByRole("button", { name: "Save", exact: true }).press("Enter");
  await expect(drawer).toBeHidden({ timeout: 20_000 });
}

test("pages send the policy, and it blocks what it should", async ({ page, request, violations }) => {
  for (const route of ["/", "/settings", "/about", "/design"]) {
    const policy = (await request.get(route)).headers()["content-security-policy"];
    expect(policy, route).toContain("default-src 'self'");
    expect(policy, route).toContain("frame-ancestors 'none'");
    expect(policy, route).not.toContain("'unsafe-eval'");
  }
  const bridge = (await request.get("/extension-bridge")).headers()["content-security-policy"];
  expect(bridge).toContain("frame-ancestors chrome-extension://flmcadkppebdjebeiiellmeldfbckppo chrome-extension://ehloefgfecmfjbncknaoleakbnjhkpea");
  expect(bridge).toContain("object-src 'none'");

  await openLibrary(page);
  const outcome = await page.evaluate(async () => ({
    fetch: await fetch("https://elsewhere.example/").then(() => false, () => true),
    // In a timer, because Playwright's own evaluate call may use eval whatever the policy says.
    eval: await new Promise<boolean>((resolve) => setTimeout(() => {
      try { (0, eval)("1"); resolve(false); } catch { resolve(true); }
    })),
  }));
  expect(outcome).toEqual({ fetch: true, eval: true });
  await expect.poll(() => violations.join("\n")).toMatch(/connect-src blocked https:\/\/elsewhere\.example/);
  await expect.poll(() => violations.join("\n")).toMatch(/script-src blocked eval/);
  // These were the point of the test.
  violations.length = 0;
});

test("links, notes and item pages work under the policy", async ({ page }) => {
  await openLibrary(page);
  await save(page, { text: "https://example.com/policy-check" });
  await save(page, { text: "A note saved under the policy" });
  await expect(page.locator("[data-item-id]")).toHaveCount(2);
  for (const href of await page.locator('[data-item-id] a[href^="/items/"]').evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute("href")!))])) {
    await page.goto(href);
    await expect(page.getByTestId("item-page-scroll").or(page.getByRole("main")).first()).toBeVisible();
  }
});

test("images show, give their colors and give their text under the policy", async ({ page }) => {
  const screenshot = await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="320"><rect width="900" height="320" fill="white"/><text x="45" y="110" font-family="sans-serif" font-size="58" fill="black">Invoice 4823</text><rect x="760" y="30" width="100" height="260" fill="#FF0000"/></svg>')).png().toBuffer();
  await openLibrary(page);
  await save(page, { files: { name: "receipt.png", mimeType: "image/png", buffer: screenshot } });
  await page.goto((await page.locator('[data-item-id] a[href^="/items/"]').first().getAttribute("href"))!);
  const tools = page.getByRole("region", { name: "Image 1 tools" });
  const choose = async (name: string) => {
    await page.getByRole("button", { name: "Current image actions", exact: true }).click();
    await page.getByRole("menuitem", { name, exact: true }).click();
  };
  await choose("Extract palette");
  await expect(tools.getByRole("button", { name: "Copy color #FF0000", exact: true })).toBeVisible();
  await choose("Read text");
  await expect(tools.getByRole("region", { name: "Extracted text from image 1" })).toContainText("Invoice 4823", { timeout: 60_000 });
});

test("PDFs, scanned ones too, render and are found by their text under the policy", async ({ page }) => {
  await openLibrary(page);
  await save(page, { files: { name: "reference.pdf", mimeType: "application/pdf", buffer: Buffer.from(pdfFixture(["Unicorn reference"])) } });
  await page.getByRole("searchbox", { name: "Search", exact: true }).fill("unicorn");
  await expect(page.locator("[data-item-id]")).toHaveCount(1);
  await page.goto((await page.locator('[data-item-id] a[href^="/items/"]').first().getAttribute("href"))!);
  await expect(page.locator(".keepall-pdf-text:visible")).toContainText("Unicorn reference");

  // A scan's images decode in WebAssembly.
  await page.goto("/");
  await expect(page.locator("[data-item-id]")).toHaveCount(1);
  await save(page, { files: path.resolve("test-support/scanned.pdf") });
  await page.getByRole("searchbox", { name: "Search", exact: true }).fill("scanned");
  await expect(page.locator("[data-item-id]")).toHaveCount(1);
  await page.goto((await page.locator('[data-item-id] a[href^="/items/"]').first().getAttribute("href"))!);
  const canvas = page.locator("canvas[aria-label='PDF page 1']");
  await expect(canvas).toBeVisible();
  await expect.poll(() => canvas.evaluate((element: HTMLCanvasElement) => {
    const pixels = element.getContext("2d")!.getImageData(0, 0, element.width, element.height).data;
    for (let index = 0; index < pixels.length; index += 4) if (pixels[index] < 100 && pixels[index + 3] === 255) return true;
    return false;
  })).toBe(true);
});

test("a video plays, and a backup exports and imports, under the policy", async ({ page }) => {
  await openLibrary(page);
  await page.keyboard.press("Alt+k");
  const drawer = page.getByRole("dialog", { name: "Save to Keepall", exact: true });
  await drawer.locator("input[data-capture-files]").setInputFiles(path.resolve("e2e/fixtures/tiny.mp4"));
  await expect(drawer.getByText("Video: tiny.mp4")).toBeVisible();
  await drawer.getByRole("button", { name: "Save", exact: true }).press("Enter");
  await expect(drawer).toBeHidden({ timeout: 20_000 });
  await page.goto((await page.locator('[data-item-id] a[href^="/items/"]').first().getAttribute("href"))!);
  const video = page.getByRole("region", { name: "Video player" }).locator("video");
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.duration)).toBeGreaterThan(0);
  await video.evaluate((element: HTMLVideoElement) => { element.muted = true; return element.play(); });
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThan(0);

  await page.goto("/settings");
  await page.getByRole("tab", { name: "Storage & backups", exact: true }).click();
  const backup = page.getByRole("region", { name: "Backup" });
  const download = page.waitForEvent("download");
  await backup.getByRole("button", { name: "Export backup", exact: true }).click();
  await backup.locator('input[accept*="application/zip"]').setInputFiles(await (await download).path());
  await page.getByRole("dialog", { name: "Import backup", exact: true }).getByRole("button", { name: "Replace library", exact: true }).click();
  await page.getByRole("dialog", { name: "Replace library?", exact: true }).getByRole("button", { name: "Confirm replacement", exact: true }).click();
  await expect(backup).toContainText("Library replaced from backup.");
});

test("a PDF waiting for review opens in the browser's viewer under the policy", async ({ page }, testInfo) => {
  await openLibrary(page);
  await page.evaluate(async (bytes) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("keepall"); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
    });
    const file = { fileId: "waiting-pdf", name: "waiting.pdf", mimeType: "application/pdf", kind: "document", size: bytes.length, format: "pdf" };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(["agentProposals", "agentFiles"], "readwrite");
      tx.objectStore("agentFiles").put({ id: file.fileId, requestId: "request-1", name: file.name, mimeType: file.mimeType, bytes: new Uint8Array(bytes), createdAt: 1 });
      tx.objectStore("agentProposals").put({
        id: "proposal-1", pairingId: "pairing-1", agentName: "Codex", status: "open", createdAt: 1, updatedAt: 1,
        requests: [{ id: "request-1", tool: "save_file", request: { kind: "save_file", files: [file], gallery: false, itemIds: ["waiting-item"], tags: [] }, text: "Save waiting.pdf", seen: {}, addedAt: 1 }],
      });
      tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, [...pdfFixture(["Waiting for review"])]);
  await page.goto("/review");
  await page.getByRole("button", { name: "Review “waiting”" }).click();
  await expect(page.getByRole("dialog").locator('iframe[src^="blob:"]')).toBeVisible();
  // Chrome shows a PDF through its built-in extension, in a frame inside the blob's frame.
  await expect.poll(() => page.frames().some((frame) => frame.url().startsWith("chrome-extension://"))).toBe(true);
  await page.waitForTimeout(1_000);
  await page.screenshot({ path: testInfo.outputPath("pending-pdf.png") });
});

test("Settings, the website, the design site and Contact load under the policy", async ({ page }) => {
  await page.goto("/settings");
  for (const tab of await page.getByRole("tab").all()) await tab.click();
  for (const route of ["/about", "/blog", "/blog/browser-bookmarks", "/help/getting-started", "/fr/about", "/design", "/design/menu", "/design/motion", "/connect", "/trash"]) {
    await page.goto(route);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  }
  await page.route("**/api/contact", (route) => route.fulfill({ json: route.request().method() === "GET" ? { available: true } : { accepted: true } }));
  await page.goto("/contact");
  await page.getByLabel("Name", { exact: true }).fill("Preview tester");
  await page.getByLabel("Email", { exact: true }).fill("preview@example.com");
  await page.getByLabel("Message", { exact: true }).fill("Thanks for adding bookmark imports.");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("button", { name: "Message submitted" })).toBeDisabled();
});

declare const chrome: {
  storage: { local: { set(values: Record<string, string>): Promise<void> } };
  tabs: { query(query: { active: boolean; currentWindow: boolean }): Promise<Array<{ id: number }>> };
  action: { getTitle(details: { tabId: number }): Promise<string> };
};
declare function saveTab(tab: { id: number }): Promise<void>;

base("the extension saves through the hidden bridge under the policy", async () => {
  const profile = await mkdtemp(path.join(tmpdir(), "keepall-policy-"));
  const extension = path.resolve("extension");
  const context = await chromium.launchPersistentContext(profile, {
    channel: "chromium", headless: true, args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
  });
  try {
    const violations = await collectViolations(context);
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
    await worker.evaluate((value) => chrome.storage.local.set({ origin: value }), origin);
    const page = await context.newPage();
    await page.route(`${origin}/test-article`, (route) => route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Example article</title>" }));
    await page.goto(`${origin}/test-article`);
    expect(await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await saveTab(tab);
      return chrome.action.getTitle({ tabId: tab.id });
    })).toBe("Link saved to Keepall");
    await page.goto(`${origin}/`);
    await expect(page.getByText("Example article", { exact: true })).toBeVisible();
    expect(violations).toEqual([]);
  } finally {
    await context.close();
    await rm(profile, { recursive: true, force: true });
  }
});
