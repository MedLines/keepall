import { expect, test, type Page } from "@playwright/test";

// From 60 items up only the cards near the screen are mounted, and an open editor lives in its card.

test.use({ serviceWorkers: "block", viewport: { width: 1280, height: 800 } });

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
    const transaction = db.transaction(["items", "collections"], "readwrite");
    transaction.objectStore("collections").put({ id: "reading", name: "Reading", createdAt: 1, pinnedItemIds: [] });
    for (let index = 0; index < 200; index += 1) {
      // The oldest note is the only one without a collection, so it is far down the full library.
      transaction.objectStore("items").put({
        type: "note", id: `note-${index}`, title: `Note ${index}`, content: "Saved text. ".repeat(1 + index % 9), format: "plain",
        createdAt: index + 1, updatedAt: index + 1, collectionIds: index === 0 ? [] : ["reading"], tagIds: [],
      });
    }
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
  });
  await page.reload();
  await expect(page.locator('[data-item-id="note-199"]')).toBeVisible();
});

const editor = (page: Page) => page.getByRole("textbox", { name: "Note content", exact: true });

async function startEdit(page: Page, id: string) {
  await page.locator(`[data-item-id="${id}"]`).hover();
  await page.locator(`[data-item-actions="${id}"]`).click();
  await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  await expect(editor(page)).toBeVisible();
}

async function saveNote(page: Page, text: string) {
  await page.keyboard.press("Alt+k");
  const capture = page.getByRole("dialog", { name: "Save to Keepall", exact: true });
  await capture.getByRole("textbox", { name: "Link, note, or image", exact: true }).fill(text);
  await capture.getByRole("button", { name: "Save", exact: true }).click();
  await expect(capture).toBeHidden();
}

/** A visible card, by its text: an untitled note has no other name. */
const savedCard = (page: Page, text: string) => page.locator("[data-masonry-scope] [data-item-id]").filter({ hasText: text });

test("Back from an open editor to a view without its card keeps the library up to date", async ({ page, context }) => {
  await page.getByRole("button", { name: /^Unsorted/ }).or(page.getByRole("link", { name: /^Unsorted/ })).first().click();
  await expect(page.locator('[data-item-id="note-199"]')).toHaveCount(0);
  await startEdit(page, "note-0");
  await page.goBack();
  await expect(page.locator('[data-item-id="note-199"]')).toBeVisible();
  await expect(editor(page)).toHaveCount(0);

  await saveNote(page, "Saved in this tab");
  await expect(savedCard(page, "Saved in this tab")).toBeVisible();

  const other = await context.newPage();
  await other.goto("/");
  await expect(savedCard(other, "Saved in this tab")).toBeVisible();
  await saveNote(other, "Saved in another tab");
  await expect(savedCard(other, "Saved in another tab")).toBeVisible();
  await other.close();
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(savedCard(page, "Saved in another tab")).toBeVisible();
});

test("a window narrowed until the edited card is unmounted keeps the library up to date", async ({ page }) => {
  const grid = page.locator("[data-masonry-scope]");
  await grid.hover();
  await page.mouse.wheel(0, 6000);
  await expect(page.locator('[data-item-id="note-199"]')).toHaveCount(0);
  const id = await grid.evaluate((node) => [...node.querySelectorAll<HTMLElement>("[data-item-id]")]
    .find((card) => card.getBoundingClientRect().top > 150 && card.getBoundingClientRect().bottom < 700)!.dataset.itemId!);
  await startEdit(page, id);
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(page.locator(`[data-item-id="${id}"]`)).toHaveCount(0);
  await expect(editor(page)).toHaveCount(0);

  await page.setViewportSize({ width: 1280, height: 800 });
  await saveNote(page, "Saved after the resize");
  await grid.hover();
  await page.mouse.wheel(0, -20000);
  await expect(savedCard(page, "Saved after the resize")).toBeVisible();
  await expect(editor(page)).toHaveCount(0);
});
