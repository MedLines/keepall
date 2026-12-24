import { expect, test, type Page } from "@playwright/test";

test.use({ serviceWorkers: "block", viewport: { width: 1280, height: 900 } });

const ALL = ["filed", "loose", "tagged", "untagged"];
const LINKS = {
  tag: { from: "filed", link: "Design", heading: "Design", search: "?tag=design", shows: ["filed", "loose", "tagged"] },
  collection: { from: "filed", link: "Reading", heading: "Reading", search: "?collection=reading", shows: ["filed", "untagged"] },
  Unsorted: { from: "loose", link: "Unsorted", heading: "Unsorted", search: "?unsorted=1", shows: ["loose", "tagged"] },
} as const;

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(["collections", "items", "preferences", "tags"], "readwrite");
      tx.objectStore("collections").put({ id: "reading", name: "Reading", createdAt: 1, pinnedItemIds: [] });
      tx.objectStore("preferences").put({ id: "library", pinnedCollectionIds: ["reading"] });
      tx.objectStore("tags").put({ id: "design", name: "Design", createdAt: 1 });
      const note = (id: string, title: string, collectionIds: string[], tagIds: string[]) => tx.objectStore("items").put({
        id, type: "note", title, content: `${title} body`, format: "plain", collectionIds, tagIds, createdAt: 1, updatedAt: 1,
      });
      note("filed", "Kite in a folder", ["reading"], ["design"]);
      note("loose", "Kite on its own", [], ["design"]);
      note("tagged", "Lamp", [], ["design"]);
      note("untagged", "Chair", ["reading"], []);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  });
  await page.reload();
  await expectLibrary(page, "All items", "", ALL);
});

/** The heading, the address and the cards must all name the same view. */
async function expectLibrary(page: Page, heading: string, search: string, ids: readonly string[]) {
  await expect(page.getByRole("dialog", { name: "Full item view", exact: true })).toHaveCount(0);
  await expect(page.locator("#library-heading")).toHaveText(heading);
  await expect.poll(() => page.evaluate(() => location.pathname + location.search)).toBe(`/${search}`);
  await expect.poll(() => page.getByRole("main").locator("[data-item-id]")
    .evaluateAll((cards) => cards.map((card) => card.getAttribute("data-item-id")).sort())).toEqual([...ids].sort());
}

async function searchFor(page: Page, text: string) {
  await page.getByRole("searchbox", { name: "Search" }).fill(text);
  await expect(page).toHaveURL(new RegExp(`q=${text}`));
}

async function openItem(page: Page, id: string) {
  await page.getByRole("main").locator(`[data-item-id="${id}"]`).focus();
  await page.keyboard.press("Enter");
  const viewer = page.getByRole("dialog", { name: "Full item view", exact: true });
  await expect(viewer).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/items/${id}`));
  return viewer;
}

async function followItemLink(page: Page, id: string, link: string) {
  await (await openItem(page, id)).getByRole("link", { name: link, exact: true }).click();
}

for (const [kind, { from, link, heading, search, shows }] of Object.entries(LINKS)) {
  test(`an item's ${kind} link opens its view after a search`, async ({ page }) => {
    await searchFor(page, "Kite");
    await expectLibrary(page, "All items", "?q=Kite", ["filed", "loose"]);
    await followItemLink(page, from, link);
    await expectLibrary(page, heading, search, shows);
    await expect(page.getByRole("searchbox", { name: "Search" })).toHaveValue("");
  });

  test(`an item's ${kind} link opens its view after another filter`, async ({ page }) => {
    await page.getByRole("combobox", { name: /^Filter by type/ }).click();
    await page.getByRole("option", { name: /Notes/ }).click();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/type=note/);
    await followItemLink(page, from, link);
    await expectLibrary(page, heading, search, shows);
  });
}

test("an item link returns to a view the library showed before another item link", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Sidebar" });
  await sidebar.getByRole("button", { name: /^Unsorted/ }).click();
  await expectLibrary(page, "Unsorted", "?unsorted=1", LINKS.Unsorted.shows);
  await followItemLink(page, "loose", "Design");
  await expectLibrary(page, "Design", "?tag=design", LINKS.tag.shows);
  await followItemLink(page, "loose", "Unsorted");
  await expectLibrary(page, "Unsorted", "?unsorted=1", LINKS.Unsorted.shows);
});

test("the same item link works again after a search", async ({ page }) => {
  await followItemLink(page, "filed", "Design");
  await expectLibrary(page, "Design", "?tag=design", LINKS.tag.shows);
  await page.getByRole("button", { name: "Remove tag filter: Design" }).click();
  await expectLibrary(page, "All items", "", ALL);
  await searchFor(page, "Kite");
  await followItemLink(page, "filed", "Design");
  await expectLibrary(page, "Design", "?tag=design", LINKS.tag.shows);
});

test("an item opened right after a search goes Back to that search", async ({ page }) => {
  await page.getByRole("searchbox", { name: "Search" }).fill("Kite");
  // Opened from the page, before the library has written the search into the address.
  await page.getByRole("main").locator('[data-item-id="filed"]').evaluate((card) => card.querySelector<HTMLAnchorElement>('a[href^="/items/"]')!.click());
  await expect(page.getByRole("dialog", { name: "Full item view", exact: true })).toBeVisible();
  await page.goBack();
  await expectLibrary(page, "All items", "?q=Kite", ["filed", "loose"]);
  await followItemLink(page, "filed", "Design");
  await expectLibrary(page, "Design", "?tag=design", LINKS.tag.shows);
});

test("Back and Forward step through a search, an item and its tag", async ({ page }) => {
  const viewer = page.getByRole("dialog", { name: "Full item view", exact: true });
  await searchFor(page, "Kite");
  await followItemLink(page, "filed", "Design");
  await expectLibrary(page, "Design", "?tag=design", LINKS.tag.shows);
  await page.goBack();
  await expect(viewer).toBeVisible();
  await page.goBack();
  await expectLibrary(page, "All items", "?q=Kite", ["filed", "loose"]);
  await expect(page.getByRole("searchbox", { name: "Search" })).toHaveValue("Kite");
  await page.goForward();
  await expect(viewer).toBeVisible();
  await page.goForward();
  await expectLibrary(page, "Design", "?tag=design", LINKS.tag.shows);
});

test("fast folder clicks keep the last folder after an item link and after Back", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Sidebar" });
  // Clicks sent from the page land closer together than the library's address writes.
  const clickThrough = (afterBack = false) => sidebar.evaluate(async (node, afterBack) => {
    if (afterBack) await new Promise((resolve) => { addEventListener("popstate", resolve, { once: true }); history.back(); });
    const rows = Array.from(node.querySelectorAll("button"));
    const row = (name: string) => rows.find((button) => button.textContent?.startsWith(name))!;
    for (let i = 0; i < 6; i += 1) { row("Unsorted").click(); row("Reading").click(); }
  }, afterBack);
  await searchFor(page, "Kite");
  await followItemLink(page, "filed", "Design");
  await expect(page.locator("#library-heading")).toHaveText("Design");
  await sidebar.getByRole("button", { name: /^All items/ }).click();
  await page.getByRole("button", { name: "Remove tag filter: Design" }).click();
  await expectLibrary(page, "All items", "", ALL);
  await clickThrough();
  await expectLibrary(page, "Reading", "?collection=reading", LINKS.collection.shows);
  await page.goBack();
  await expectLibrary(page, "All items", "", ALL);
  await page.goForward();
  await expect(page.locator("#library-heading")).toHaveText("Reading");
  await clickThrough(true);
  await expectLibrary(page, "Reading", "?collection=reading", LINKS.collection.shows);
});

test("Back right after a folder click keeps the address and the library together", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Sidebar" });
  await sidebar.getByRole("button", { name: /^Unsorted/ }).click();
  await expectLibrary(page, "Unsorted", "?unsorted=1", LINKS.Unsorted.shows);
  await sidebar.evaluate(async (node) => {
    Array.from(node.querySelectorAll("button")).find((button) => button.textContent?.startsWith("Reading"))!.click();
    history.back();
    // Longer than the library waits before it writes the folder's address.
    await new Promise((resolve) => setTimeout(resolve, 300));
  });
  await expectLibrary(page, "All items", "", ALL);
  await page.goForward();
  await expectLibrary(page, "Unsorted", "?unsorted=1", LINKS.Unsorted.shows);
});
