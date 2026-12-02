import { expect, test, type Page } from "@playwright/test";

test.use({ serviceWorkers: "block", viewport: { width: 1280, height: 800 } });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("keepall-shell-panel-open", "closed"));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("items", "readwrite");
      const base = { collectionIds: [], tagIds: [], createdAt: 1, updatedAt: 1 };
      tx.objectStore("items").put({ ...base, id: "viewer-note", type: "note", title: "Viewer note", content: "Note body", format: "plain" });
      tx.objectStore("items").put({ ...base, id: "viewer-link", type: "link", title: "Viewer link", url: "https://example.com/article", previewTitle: "Viewer link", previewDescription: "Saved link description", noteContent: "Saved link notes", noteFormat: "plain" });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  });
  await page.reload();
  await expect(page.locator('[data-item-id="viewer-note"]')).toBeVisible();
});

async function openFromCard(page: Page, id: string) {
  const card = page.locator(`[data-item-id="${id}"]`);
  await card.focus();
  await page.keyboard.press("Enter");
  const viewer = page.getByRole("dialog", { name: "Full item view", exact: true });
  await expect(viewer).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/items/${id}`));
  return { card, viewer };
}

/** Presses Tab and Shift+Tab with no waits between presses; focus must never land outside the viewer. */
async function expectTabTrapped(page: Page) {
  const stops = await page.evaluate(() => {
    const viewer = document.querySelector("[data-item-route-viewer]")!;
    const escapes: string[] = [];
    Object.assign(window, { viewerEscapes: escapes });
    document.addEventListener("focusin", (event) => {
      const target = event.target as Element;
      if (!target.closest("[data-item-route-viewer]")) escapes.push(target.outerHTML.slice(0, 120));
    });
    return Array.from(viewer.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, [contenteditable], [tabindex]"))
      .filter((node) => node.tabIndex >= 0 && !node.matches(":disabled") && !node.closest("[inert]") && node.checkVisibility({ visibilityProperty: true })).length;
  });
  expect(stops).toBeGreaterThan(1);
  for (const key of ["Tab", "Shift+Tab"]) {
    for (let press = 0; press < stops * 2 + 2; press += 1) await page.keyboard.press(key);
    const outside = await page.evaluate(() => document.activeElement?.closest("[data-item-route-viewer]") ? null : document.activeElement?.outerHTML.slice(0, 120) ?? "none");
    expect(outside, `${key} left the viewer`).toBeNull();
  }
  expect(await page.evaluate(() => (window as unknown as { viewerEscapes: string[] }).viewerEscapes)).toEqual([]);
}

test("the full item viewer takes focus, keeps Tab inside, closes on Escape and returns focus to the card", { tag: "@smoke" }, async ({ page }) => {
  const { card, viewer } = await openFromCard(page, "viewer-note");
  await expect(viewer.getByRole("heading", { name: "Viewer note", level: 1 })).toBeVisible();
  await expect.poll(() => viewer.evaluate((node) => node.contains(document.activeElement))).toBe(true);
  await expect(page.locator("#route-content")).toHaveJSProperty("inert", true);
  await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
  await expectTabTrapped(page);
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
  await expect(card).toBeFocused();
  await expect(page.locator("#route-content")).toHaveJSProperty("inert", false);
  await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
});

test("Tab wraps from any kind of tabbable at the viewer's ends", async ({ page }) => {
  const { viewer } = await openFromCard(page, "viewer-note");
  await expect(viewer.getByRole("heading", { name: "Viewer note", level: 1 })).toBeVisible();
  // The viewer shares Dialog's tabbable rules, so a disclosure summary at the end wraps like a button would.
  await viewer.evaluate((node) => {
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = "More";
    summary.dataset.lastStop = "";
    details.append(summary, "Details");
    node.append(details);
  });
  const last = viewer.locator("[data-last-stop]");
  await last.focus();
  await page.keyboard.press("Tab");
  await expect.poll(() => viewer.evaluate((node) => node.contains(document.activeElement) && !document.activeElement?.hasAttribute("data-last-stop"))).toBe(true);
  await page.keyboard.press("Shift+Tab");
  await expect(last).toBeFocused();
});

test("Escape in a dialog opened from the viewer closes only that dialog, and Back closes the viewer", async ({ page }) => {
  const { card, viewer } = await openFromCard(page, "viewer-link");
  await viewer.getByRole("button", { name: "Edit details", exact: true }).click();
  const editor = page.getByRole("dialog", { name: "Edit link details", exact: true });
  await expect(editor).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(editor).toHaveCount(0);
  await expect(viewer).toBeVisible();
  await expect.poll(() => viewer.evaluate((node) => node.contains(document.activeElement))).toBe(true);
  await page.goBack();
  await expect(viewer).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
  await expect(card).toBeFocused();
});
