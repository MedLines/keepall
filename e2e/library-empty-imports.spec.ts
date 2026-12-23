import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });

test("both imports stay available when the active library is empty and Trash has items", async ({ page }, testInfo) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Import your bookmarks", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Import backup", exact: true })).toBeVisible();
  await page.evaluate(async () => {
    const request = indexedDB.open("keepall");
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction("items", "readwrite");
        tx.objectStore("items").put({ id: "trash-only", type: "note", title: "", content: "Deleted note",
          tagIds: [], collectionIds: [], createdAt: 1, updatedAt: 2, deletedAt: 3 });
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("empty-with-trash-desktop.png") });
  await page.setViewportSize({ width: 390, height: 844 });
  const closeNavigation = page.getByRole("button", { name: "Close navigation", exact: true });
  if (await closeNavigation.isVisible()) await closeNavigation.click();
  // The four start cards stack on a phone, so the imports start below the fold. Scrolling has to bring each fully in.
  for (const choice of [page.getByRole("button", { name: "Import your bookmarks", exact: true }), page.getByRole("link", { name: "Import backup", exact: true })]) {
    await choice.scrollIntoViewIfNeeded();
    await expect(choice).toBeInViewport({ ratio: .99 });
  }
  await page.screenshot({ path: testInfo.outputPath("empty-with-trash-mobile.png") });
  await page.setViewportSize({ width: 1280, height: 720 });
  // The bookmarks card opens the file picker straight away, with no dialog in between.
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Import your bookmarks", exact: true }).click();
  expect((await chooser).isMultiple()).toBe(false);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("link", { name: "Import backup", exact: true }).click();
  await expect(page.getByRole("button", { name: "Import backup", exact: true })).toBeVisible();
});
