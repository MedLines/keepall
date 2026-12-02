import { expect, test, type Locator, type Page } from "@playwright/test";
import { openJumpPalette } from "./jump-palette";

test.use({ serviceWorkers: "block", viewport: { width: 1280, height: 800 } });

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
      const transaction = db.transaction(["items", "collections"], "readwrite");
      const base = { tagIds: [], collectionIds: [], createdAt: 1, updatedAt: 1 };
      transaction.objectStore("items").put({ ...base, id: "note", type: "note", title: "Note", content: "Note body" });
      transaction.objectStore("items").put({ ...base, id: "trashed", type: "note", title: "Trashed note", content: "Keep in Trash", deletedAt: 2 });
      transaction.objectStore("collections").put({ id: "folder", name: "Folder", createdAt: 1, pinnedItemIds: [] });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
  });
  await page.reload();
  await expect(page.locator('[data-item-id="note"]')).toBeVisible();
});

/**
 * Presses Tab and Shift+Tab through three full cycles with no waits between presses. Base UI's focus
 * guards move focus back into the popup one frame late, so focus must never reach a guard or the page.
 */
async function expectTabTrapped(page: Page, dialog: Locator, first: Locator, last: Locator) {
  await expect(dialog).toBeVisible();
  const stops = await dialog.evaluate((element) => {
    element.setAttribute("data-trap-check", "");
    const escapes: string[] = [];
    Object.assign(window, { trapEscapes: escapes });
    document.addEventListener("focusin", (event) => {
      const target = event.target as Element;
      if (!target.closest("[data-trap-check]")) escapes.push(target.outerHTML.slice(0, 120));
    });
    const focusable = "a[href], button, input, select, textarea, [tabindex]";
    return Array.from(element.querySelectorAll<HTMLElement>(focusable)).filter((candidate) =>
      candidate.tabIndex >= 0 && !candidate.matches(":disabled") && !candidate.closest("[inert]")
      && candidate.checkVisibility({ visibilityProperty: true })).length;
  });
  expect(stops).toBeGreaterThan(1);
  await last.focus();
  await page.keyboard.press("Tab");
  await expect(first).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(last).toBeFocused();
  for (const key of ["Tab", "Shift+Tab"]) {
    for (let press = 0; press < stops * 3; press += 1) {
      await page.keyboard.press(key);
      const active = await page.evaluate(() => document.activeElement?.closest("[data-trap-check]") ? null : document.activeElement?.outerHTML.slice(0, 120) ?? "none");
      expect(active, `${key} press ${press + 1} left the dialog`).toBeNull();
    }
  }
  expect(await page.evaluate(() => (window as unknown as { trapEscapes: string[] }).trapEscapes)).toEqual([]);
}

test("Empty Trash confirmation keeps Tab inside", async ({ page }) => {
  await page.getByRole("button", { name: "Trash", exact: true }).click();
  await page.getByRole("button", { name: "Empty Trash", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expectTabTrapped(page, dialog, dialog.getByRole("button", { name: "Close" }), dialog.getByRole("button", { name: "Empty Trash", exact: true }));
});

test("item edit dialog keeps Tab inside", async ({ page }) => {
  const note = page.locator('[data-item-id="note"]');
  await note.hover();
  await note.getByRole("button", { name: "Actions for Note", exact: true }).click();
  await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expectTabTrapped(page, dialog, dialog.getByRole("button", { name: "Close" }), dialog.getByRole("button", { name: "Save note", exact: true }));
});

test("Quick Preview keeps Tab inside", async ({ page }) => {
  await page.locator('[data-item-id="note"]').focus();
  await page.keyboard.press("Space");
  const dialog = page.getByRole("dialog", { name: "Note" });
  await expect(dialog).toBeFocused();
  await expectTabTrapped(page, dialog, dialog.getByRole("button", { name: "Close preview" }), dialog.getByRole("button", { name: "Open full item" }));
});

test("jump palette keeps Tab inside", async ({ page }) => {
  const dialog = await openJumpPalette(page, "Collections");
  await expectTabTrapped(page, dialog, dialog.getByRole("combobox", { name: "Search collections and tags" }), dialog.getByRole("button").last());
});

test("collection browser in the capture drawer keeps Tab inside", async ({ page }) => {
  await page.keyboard.press("Alt+k");
  const capture = page.getByRole("dialog", { name: "Save to Keepall" });
  await capture.getByRole("button", { name: "Browse all collections" }).click();
  const dialog = page.getByRole("dialog", { name: "Choose a collection" });
  await expectTabTrapped(page, dialog, dialog.getByRole("button", { name: "Close" }), dialog.getByRole("button").last());
});
