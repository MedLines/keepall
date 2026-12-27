// What installing the service worker downloads: everything the library loads, and none of the website's or design site's own files.
import { expect, test, type Page } from "@playwright/test";
import { pdfFixture } from "../test-support/pdf-fixture";

// Each test installs the service worker first, which downloads about 9 MB.
test.describe.configure({ timeout: 120_000 });

const LIBRARY_ROUTES = ["/", "/items/any", "/settings", "/review", "/trash", "/connect", "/~offline", "/extension-bridge"];
const ONLINE_ROUTES = ["/about", "/fr/about", "/blog", "/blog/browser-bookmarks", "/help", "/help/getting-started", "/contact", "/licenses", "/design", "/design/menu"];

/** Paths the installed service worker keeps for offline use. */
async function precachedPaths(page: Page): Promise<Set<string>> {
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 60_000 }).toBe(true);
  return new Set(await page.evaluate(async () => {
    const names = (await caches.keys()).filter((name) => name.includes("precache"));
    const requests = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()));
    return requests.flat().map((request) => decodeURIComponent(new URL(request.url).pathname));
  }));
}

/** Every built script, stylesheet and font or image file a page's HTML and page data name. */
function builtFiles(html: string): string[] {
  return [...new Set(Array.from(html.matchAll(/static\/(?:chunks|css|media)\/[^"'\\\s?&]+/g), ([file]) => `/_next/${decodeURIComponent(file)}`))];
}

test("the offline download has every file the library's pages load, and leaves out the website and design site", async ({ page, request }) => {
  const precached = await precachedPaths(page);
  expect(precached).toContain("/~offline");

  for (const route of LIBRARY_ROUTES) {
    const files = builtFiles(await (await request.get(route)).text());
    expect(files.length, route).toBeGreaterThan(0);
    expect(files.filter((file) => !precached.has(file)), route).toEqual([]);
  }

  expect([...precached].filter((file) => /\/app\/(\(design\)|\(app\)\/(fr|ar|es|about|help|contact|changelog|privacy|licenses|extension-privacy|blog))\//.test(file))).toEqual([]);
  expect([...precached].filter((file) => file.endsWith(".webp"))).toEqual([]);
});

test("the website and the design site still open online with the service worker in charge", async ({ page }) => {
  await precachedPaths(page);
  const failed: string[] = [];
  page.on("response", (response) => { if (response.status() >= 400 && response.url().includes("/_next/")) failed.push(response.url()); });
  page.on("pageerror", (error) => failed.push(`${page.url()}: ${error.message}`));
  for (const route of ONLINE_ROUTES) {
    await page.goto(route);
    await expect(page.getByRole("heading").first()).toBeVisible();
  }
  expect(failed).toEqual([]);
});

test("offline, a browser that never opened a PDF restores a backup with one, opens it and saves another", async ({ page, browser }) => {
  const pdf = (name: string, text: string) => ({ name, mimeType: "application/pdf", buffer: Buffer.from(pdfFixture([text])) });
  const savePdf = async (target: Page, file: ReturnType<typeof pdf>, items: number) => {
    await target.keyboard.press("Alt+k");
    const drawer = target.getByRole("dialog", { name: "Save to Keepall", exact: true });
    await drawer.locator("input[data-capture-files]").setInputFiles(file);
    await expect(drawer.getByRole("region", { name: "Selected files" })).toContainText("PDF document");
    await drawer.getByRole("button", { name: "Save", exact: true }).press("Enter");
    // The drawer closes before the file is stored; its card shows once it is.
    await expect(target.locator("[data-item-id]")).toHaveCount(items, { timeout: 20_000 });
  };
  const openFound = async (target: Page, text: string) => {
    await target.getByRole("searchbox", { name: "Search", exact: true }).fill(text);
    await expect(target.locator("[data-item-id]")).toHaveCount(1);
    await target.goto((await target.locator('[data-item-id] a[href^="/items/"]').first().getAttribute("href"))!);
    await expect(target.locator(".keepall-pdf-text:visible")).toContainText(text);
    await expect(target.locator("canvas[aria-label='PDF page 1']")).toBeVisible();
  };

  // The backup comes from another browser, so this one has loaded no PDF code of its own.
  const other = await browser.newContext({ serviceWorkers: "block" });
  const source = await other.newPage();
  await source.goto("/");
  await expect(source.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
  await savePdf(source, pdf("restored.pdf", "Restored walrus"), 1);
  await source.goto("/settings");
  await source.getByRole("tab", { name: "Storage & backups", exact: true }).click();
  const download = source.waitForEvent("download");
  await source.getByRole("region", { name: "Backup" }).getByRole("button", { name: "Export backup", exact: true }).click();
  const archive = await (await download).path();

  // Someone who has used Keepall: the service worker has seen the library and Settings load once.
  await precachedPaths(page);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
  expect(await page.evaluate(() => performance.getEntriesByType("resource").filter((entry) => entry.name.includes("/pdfjs/")).length)).toBe(0);
  await page.context().setOffline(true);
  await page.reload();
  await page.getByRole("tab", { name: "Storage & backups", exact: true }).click();
  const backup = page.getByRole("region", { name: "Backup" });
  await backup.locator('input[accept*="application/zip"]').setInputFiles(archive);
  await page.getByRole("dialog", { name: "Import backup", exact: true }).getByRole("button", { name: "Replace library", exact: true }).click();
  await page.getByRole("dialog", { name: "Replace library?", exact: true }).getByRole("button", { name: "Confirm replacement", exact: true }).click();
  await expect(backup).toContainText("Library replaced from backup.");

  await page.goto("/");
  await openFound(page, "Restored walrus");
  await page.goto("/");
  await expect(page.locator("[data-item-id]")).toHaveCount(1);
  await savePdf(page, pdf("offline.pdf", "Offline narwhal"), 2);
  await openFound(page, "Offline narwhal");
  await other.close();
});
