import { expect, test, type Page } from "@playwright/test";

test.use({ serviceWorkers: "block" });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const transaction = db.transaction(["items", "collections", "tags"], "readwrite");
    for (const [id, name] of [["reading", "Reading"], ["writing", "Writing"]]) {
      transaction.objectStore("collections").put({ id, name, createdAt: 1, pinnedItemIds: [] });
    }
    for (const [id, name] of [["work", "Work"], ["reference", "Reference"], ["later", "Later"]]) {
      transaction.objectStore("tags").put({ id, name, createdAt: 1 });
    }
    const base = { type: "note", createdAt: 1, updatedAt: 1, content: "Saved content" };
    transaction.objectStore("items").put({ ...base, id: "one", title: "One", collectionIds: ["reading"], tagIds: ["work", "reference"] });
    transaction.objectStore("items").put({ ...base, id: "two", title: "Two", collectionIds: ["writing"], tagIds: ["reference"] });
    transaction.objectStore("items").put({ ...base, id: "other", title: "Other", collectionIds: ["writing"], tagIds: ["reference"] });
    transaction.objectStore("items").put({ ...base, type: "link", id: "link", title: "Legacy link", url: "https://example.com", collectionIds: ["reading"], tagIds: ["reference"], previewStatus: "ready", previewRetry: "none" });
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
  });
  await page.reload();
});

async function closeNavigation(page: Page) {
  const close = page.getByRole("button", { name: "Close navigation", exact: true });
  if (await close.isVisible()) await close.click();
}

async function readItems(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const items = await new Promise<Array<{ id: string; tagIds: string[]; collectionIds: string[] }>>((resolve, reject) => {
      const request = db.transaction("items").objectStore("items").getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return items;
  });
}

for (const width of [320, 1440]) {
  test(`selection organizer shares chips and handles mixed and hidden items at ${width}px`, async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.setViewportSize({ width, height: 900 });
    await closeNavigation(page);
    for (const id of ["one", "two"]) {
      const card = page.locator(`[data-item-id="${id}"]`);
      await card.getByRole("checkbox").focus();
      await card.getByRole("checkbox").press("Space");
    }
    await page.getByRole("searchbox", { name: "Search", exact: true }).fill("One");
    const bulk = page.getByRole("region", { name: "Bulk actions" });
    const organize = bulk.getByRole("button", { name: "Organize", exact: true });
    if (await organize.isVisible()) await organize.click();
    else {
      await bulk.getByRole("button", { name: "Selection actions: 2 selected", exact: true }).click();
      await page.getByRole("menuitem", { name: "Organize", exact: true }).click();
    }
    const drawer = page.getByRole("dialog", { name: "Organize 2 selected items", exact: true });
    await expect(drawer).toContainText("including 1 hidden");
    await expect(drawer).toContainText("Selected items are in different collections.");
    await expect(drawer.getByRole("button", { name: "Unsorted", exact: true })).toHaveAttribute("aria-pressed", "false");
    const partial = drawer.getByRole("button", { name: "Apply tag Work to all selected items" });
    await expect(partial).toHaveAttribute("aria-pressed", "mixed");
    await partial.click();
    await expect(partial).toHaveCount(0);
    await expect(drawer.getByRole("button", { name: "Remove tag Work from selection" })).toBeEnabled();
    await drawer.getByRole("button", { name: "Browse all collections" }).click();
    const picker = page.getByRole("dialog", { name: "Choose a collection" });
    await picker.getByRole("button", { name: "Reading", exact: true }).click();
    await expect(drawer.getByRole("button", { name: "Reading", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(drawer.getByText("Selected items are in different collections.")).toHaveCount(0);
    await drawer.getByRole("textbox", { name: "Add tag to selection" }).fill("Shared");
    await drawer.getByRole("button", { name: "Create tag “Shared”", exact: true }).click();
    await expect(drawer.getByRole("button", { name: "Remove tag Shared from selection" })).toBeEnabled();
    expect(await drawer.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`shared-organizer-${width}.png`) });
    await drawer.getByRole("button", { name: "Remove all tags", exact: true }).click();
    await expect(drawer.getByRole("list", { name: "Selected tags" })).toHaveCount(0);
    await drawer.getByRole("button", { name: "Unsorted", exact: true }).click();
    await expect(drawer.getByRole("button", { name: "Unsorted", exact: true })).toHaveAttribute("aria-pressed", "true");
    await drawer.getByRole("button", { name: "Done", exact: true }).click();
    await expect(bulk).toContainText("2 selected");
    await page.reload();
    const items = await readItems(page);
    for (const id of ["one", "two"]) {
      expect(items.find(item => item.id === id)).toMatchObject({ tagIds: [], collectionIds: [] });
    }
    expect(items.find(item => item.id === "other")).toMatchObject({ tagIds: ["reference"], collectionIds: ["writing"] });
    expect(errors).toEqual([]);
  });
}

test("the item page and its nested pickers use the shared organizer and preserve parent focus", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await closeNavigation(page);
  await page.goto("/?item=link");
  await expect(page).toHaveURL(/\/items\/link\?from=%2F$/);
  const detail = page.getByRole("complementary", { name: "Link details", exact: true });
  const organize = detail.getByRole("button", { name: "Organize", exact: true });
  await organize.click();
  const drawer = page.getByRole("dialog", { name: "Organize Legacy link", exact: true });
  await expect(drawer.getByRole("textbox", { name: "Add tag" })).toBeVisible();
  await drawer.getByRole("button", { name: "Browse all tags" }).click();
  await expect(page.getByRole("dialog", { name: "Choose a tag", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Choose a tag", exact: true })).toBeHidden();
  await expect(drawer).toBeVisible();
  await drawer.getByRole("button", { name: "Done", exact: true }).click();
  await expect(drawer).toBeHidden();
  await expect(detail).toBeVisible();
  await expect(organize).toBeFocused();
});

test.describe("addresses from before item pages", () => {
  const itemHeading = (page: Page) => page.getByTestId("item-page-scroll").getByRole("heading", { name: "Legacy link", exact: true });

  /** Every address the page went through, and whether library cards were ever on screen before the item. */
  async function watch(page: Page) {
    const addresses: string[] = [];
    page.on("framenavigated", (frame) => {
      if (frame !== page.mainFrame()) return;
      const { pathname, search } = new URL(frame.url());
      // Next rewrites the history entry with the same address when it starts; that is not a move.
      if (addresses.at(-1) !== pathname + search) addresses.push(pathname + search);
    });
    await page.addInitScript(() => {
      const seen = { library: false };
      Object.assign(window, { seen });
      new MutationObserver(() => {
        if (!document.querySelector("[data-item-route-viewer]") && document.querySelector("[data-item-id], .library-loading-card")) seen.library = true;
      }).observe(document, { childList: true, subtree: true });
    });
    return addresses;
  }

  test("a hard load with filters goes to the item once, and its way back keeps the filters", async ({ page }) => {
    const addresses = await watch(page);
    await page.goto("/help");
    await page.goto("/?q=legacy&collection=reading&layout=list&item=link");
    await expect(itemHeading(page)).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { seen: { library: boolean } }).seen.library)).toBe(false);
    const way = `/items/link?from=${encodeURIComponent("/?q=legacy&collection=reading&layout=list")}`;
    await page.waitForTimeout(500);
    // Late rewrites of the pages before it can still arrive, so the count starts at the old address.
    const old = "/?q=legacy&collection=reading&layout=list&item=link";
    expect(addresses.slice(addresses.indexOf(old))).toEqual([old, way]);
    await page.getByRole("link", { name: /^Back to/ }).click();
    await expect(page).toHaveURL("/?q=legacy&collection=reading&layout=list");
    await expect(page.locator('[data-item-id="link"]')).toBeVisible();
  });

  test("Back and Forward pass the item without returning to the old address", async ({ page }) => {
    await page.goto("/help");
    await page.goto("/?item=link");
    await expect(page).toHaveURL(/\/items\/link/);
    await expect(itemHeading(page)).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL("/help");
    await page.goForward();
    await expect(page).toHaveURL(/\/items\/link/);
    await expect(itemHeading(page)).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL("/help");
  });

  for (const way of ["/", "/?q=legacy&layout=list"]) {
    test(`Escape goes to the library view in the address: ${way}`, async ({ page }) => {
      const viewer = page.locator("[data-item-route-viewer]");
      await page.goto("/help");
      await page.goto(`${way}${way === "/" ? "?" : "&"}item=link`);
      // The second time, Back returned to the item from the library.
      for (let visit = 0; visit < 2; visit += 1) {
        await expect(viewer).toBeVisible();
        await expect(itemHeading(page)).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(page).toHaveURL(way);
        await expect(viewer).toHaveCount(0);
        await expect(page.locator('[data-item-id="link"]')).toBeVisible();
        if (visit === 0) await page.goBack();
      }
    });
  }

  test("Escape still goes back from an item opened from its card after an old address", async ({ page }) => {
    await page.goto("/help");
    await page.goto("/?item=link");
    await expect(itemHeading(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL("/");
    const entries = await page.evaluate(() => history.length);
    await page.locator('[data-item-id="link"]').focus();
    await page.keyboard.press("Enter");
    await expect(itemHeading(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL("/");
    // Going back leaves the item ahead: Forward opens it again.
    expect(await page.evaluate(() => history.length)).toBe(entries + 1);
    await page.goForward();
    await expect(itemHeading(page)).toBeVisible();
  });

  test("missing and trashed items say so, and odd IDs never leave the page looping", async ({ page }) => {
    await page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve) => { const request = indexedDB.open("keepall"); request.onsuccess = () => resolve(request.result); });
      const transaction = db.transaction("items", "readwrite");
      transaction.objectStore("items").put({ type: "note", id: "gone", title: "Gone", content: "Text", createdAt: 1, updatedAt: 1, deletedAt: 2, collectionIds: [], tagIds: [] });
      await new Promise<void>((resolve) => { transaction.oncomplete = () => resolve(); });
      db.close();
    });
    for (const id of ["never-saved", "gone", "a/../b", "100%", "<b>x</b>"]) {
      await page.goto(`/?item=${encodeURIComponent(id)}&slide=2`);
      await expect(page).toHaveURL(`/items/${encodeURIComponent(id)}?from=%2F`);
      await expect(page.getByRole("link", { name: "Open Trash", exact: true })).toBeVisible();
    }
    for (const id of [".", ".."]) {
      await page.goto(`/?item=${id}`);
      await expect(page).toHaveURL("/");
      await expect(page.locator('[data-item-id="link"]')).toBeVisible();
    }
  });
});
