// What installing the service worker downloads: everything the library loads, and none of the website's or design site's own files.
import { expect, test, type Page } from "@playwright/test";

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
  page.on("pageerror", (error) => failed.push(error.message));
  for (const route of ONLINE_ROUTES) {
    await page.goto(route);
    await expect(page.getByRole("heading").first()).toBeVisible();
  }
  expect(failed).toEqual([]);
});
