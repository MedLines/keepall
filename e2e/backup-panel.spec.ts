import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });

test("settings owns backup and import recovery", async ({ page }, testInfo) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await expect(page.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to library" })).toHaveAttribute(
    "href",
    "/",
  );

  await page.getByRole("tab", { name: "Storage & backups", exact: true }).click();

  const backup = page.getByRole("region", { name: "Backup" });
  const backupInput = backup.locator('input[accept*="application/json"]');
  await expect(backup.getByRole("button", { name: "Export backup" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Import", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Import bookmarks", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Import images", exact: true })).toHaveCount(0);
  const storage = page.getByRole("region", { name: "Storage" });
  await expect(storage).toContainText("Saved locally in this browser profile");
  await expect(storage.getByText("Site storage used")).toBeVisible();
  await expect(storage.getByRole("button", { name: "Refresh storage status" })).toBeEnabled();
  await page.screenshot({ path: testInfo.outputPath("settings-desktop.png"), fullPage: true });

  for (const theme of ["light", "dark"] as const) {
    await page.getByRole("tab", { name: "General", exact: true }).click();
    if (await page.locator("html").getAttribute("data-theme") !== theme) {
      await page.getByRole("button", { name: "Theme", exact: true }).click();
    }
    await page.getByRole("tab", { name: "Storage & backups", exact: true }).click();
    await backupInput.setInputFiles({
      name: "library.keepall.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({ format: "keepall", version: 7, exportedAt: 123, items: [], tags: [], collections: [], assets: [], preferences: { pinnedCollectionIds: [] } })),
    });
    const dialog = page.getByRole("dialog", { name: "Import backup" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveClass(/ui-popover/);
    const backdrop = await page.locator(".ui-backdrop").last().evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        backgroundImage: style.backgroundImage,
        backdropFilter: style.backdropFilter,
      };
    });
    expect(backdrop.backgroundImage).toContain("linear-gradient");
    expect(backdrop.backdropFilter).toContain("blur(8px)");
    await page.screenshot({ path: testInfo.outputPath(`backup-${theme}.png`) });
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(dialog).toBeHidden();
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("link", { name: "Help & guides", exact: true })).toBeInViewport();
  await page.screenshot({ path: testInfo.outputPath("settings-mobile.png"), fullPage: true });
  await page.getByRole("tab", { name: "Storage & backups", exact: true }).click();
  await storage.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath("storage-mobile.png") });
});

test("validated review merges newer details and replacement requires confirmation", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
  const note = (id: string, content: string, updatedAt: number, deletedAt?: number) => ({
    id, type: "note", title: "", content, tagIds: [], collectionIds: [],
    createdAt: 1, updatedAt, ...(deletedAt === undefined ? {} : { deletedAt }),
  });
  const readItems = () => page.evaluate(async () => {
    const request = indexedDB.open("keepall");
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return new Promise<{ id: string; content: string; deletedAt?: number }[]>((resolve, reject) => {
      const tx = db.transaction("items", "readonly");
      const get = tx.objectStore("items").getAll();
      get.onsuccess = () => resolve(get.result);
      get.onerror = () => reject(get.error);
      tx.oncomplete = () => db.close();
    });
  });
  await page.evaluate(async (items) => {
    const request = indexedDB.open("keepall");
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("items", "readwrite");
      for (const item of items) tx.objectStore("items").put(item);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => reject(tx.error);
    });
  }, [note("same", "Old detail", 1), note("old", "Remove later", 1), note("trash", "In Trash", 1, 3)]);
  await page.goto("/settings#storage");
  const input = page.getByRole("region", { name: "Backup" }).locator('input[accept*="application/json"]');
  const incoming = { format: "keepall", version: 7, exportedAt: 50,
    items: [note("same", "Newer detail", 10), note("new", "Fresh note", 2)],
    tags: [], collections: [], assets: [], preferences: { pinnedCollectionIds: [] } };
  const select = () => input.setInputFiles({ name: "review.keepall.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(incoming)) });
  await select();
  const review = page.getByRole("dialog", { name: "Import backup" });
  const contents = review.getByRole("table", { name: "Backup contents comparison" });
  await expect(contents.getByRole("rowheader", { name: "All items" }).locator("..")).toContainText("All items32 active22 active");
  await expect(contents.getByRole("rowheader", { name: "In Trash" }).locator("..")).toContainText("In Trash10");
  await expect(contents.getByRole("rowheader", { name: "Notes" }).locator("..")).toContainText("Notes32");
  await review.getByRole("button", { name: "Merge" }).click();
  await expect(page.locator('div.sr-only[role="status"][aria-atomic="true"]')).toContainText("Merged:");
  expect((await readItems()).find((item) => item.id === "same")?.content).toBe("Newer detail");
  expect((await readItems()).some((item) => item.id === "new")).toBe(true);
  await select();
  await review.getByRole("button", { name: "Replace library" }).click();
  const confirm = page.getByRole("dialog", { name: "Replace library?" });
  await expect(confirm).toContainText("4 items (3 active, 1 in Trash)");
  await expect.poll(() => confirm.evaluate((dialog) => dialog.contains(document.activeElement))).toBe(true);
  for (let press = 0; press < 6; press += 1) {
    await page.keyboard.press("Tab");
    await expect.poll(() => confirm.evaluate((dialog) => dialog.contains(document.activeElement)),
      { message: `Tab ${press + 1} stays inside confirmation` }).toBe(true);
  }
  await confirm.getByRole("button", { name: "Cancel" }).click();
  await expect.poll(() => review.evaluate((dialog) => dialog.contains(document.activeElement))).toBe(true);
  for (let press = 0; press < 3; press += 1) {
    await page.keyboard.press("Tab");
    await expect.poll(() => review.evaluate((dialog) => dialog.contains(document.activeElement))).toBe(true);
  }
  expect((await readItems()).length).toBe(4);
  await review.getByRole("button", { name: "Replace library" }).click();
  await confirm.getByRole("button", { name: "Confirm replacement" }).click();
  await expect(page.locator('div.sr-only[role="status"][aria-atomic="true"]')).toContainText("Library replaced from backup");
  await page.reload();
  expect((await readItems()).map((item) => item.id).sort()).toEqual(["new", "same"]);
  await input.setInputFiles({ name: "broken.json", mimeType: "application/json", buffer: Buffer.from("{}") });
  await expect(page.getByRole("region", { name: "Backup" }).getByRole("alert")).toContainText("Backup format");
  expect((await readItems()).length).toBe(2);
});

// The restore goes into a second, empty browser profile, so it can only pass if the file carries the library.
test("a backup exported from one browser restores the library in another", { tag: "@smoke" }, async ({ page, browser }) => {
  const note = "Backup note\n\nمرحبا café, exactly as typed.";
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
  await page.keyboard.press("Alt+k");
  const capture = page.getByRole("dialog", { name: "Save to Keepall", exact: true });
  await capture.getByLabel("Link, note, or image").fill(note);
  await capture.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("link", { name: /^Open Backup note/ })).toBeVisible();
  await expect(capture).toBeHidden();
  // A file attached while the drawer is still opening can be lost, so start from a fresh page and wait for focus.
  await page.reload();
  await expect(page.getByRole("link", { name: /^Open Backup note/ })).toBeVisible();
  await page.keyboard.press("Alt+k");
  await expect(capture.getByLabel("Link, note, or image")).toBeFocused();
  await capture.locator("input[data-capture-files]").setInputFiles("public/icons/icon-192.png");
  await capture.getByLabel("Optional source URL or caption").fill("Backup image");
  await capture.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("link", { name: "Open Backup image", exact: true })).toBeVisible();
  await expect(capture).toBeHidden();

  await page.goto("/settings#storage");
  const downloading = page.waitForEvent("download");
  await page.getByRole("region", { name: "Backup", exact: true }).getByRole("button", { name: "Export backup", exact: true }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/\.keepall\.zip$/);
  const file = await download.path();

  const other = await browser.newContext();
  try {
    const restored = await other.newPage();
    await restored.goto("/settings#storage");
    const backup = restored.getByRole("region", { name: "Backup", exact: true });
    await backup.locator('input[accept*="application/zip"]').setInputFiles(file);
    await restored.getByRole("dialog", { name: "Import backup", exact: true }).getByRole("button", { name: "Replace library", exact: true }).click();
    await restored.getByRole("dialog", { name: "Replace library?", exact: true }).getByRole("button", { name: "Confirm replacement", exact: true }).click();
    await expect(backup).toContainText("Library replaced from backup.");

    await restored.goto("/");
    await expect(restored.locator("[data-item-id]")).toHaveCount(2);
    const image = restored.locator("[data-item-id]").filter({ has: restored.getByRole("link", { name: "Open Backup image", exact: true }) }).locator("img").first();
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
    await restored.getByRole("link", { name: /^Open Backup note/ }).click();
    await expect(restored.getByTestId("item-page-scroll").getByText("مرحبا café, exactly as typed.")).toBeVisible();
  } finally {
    await other.close();
  }
});

for (const mode of ["merge", "replace"] as const) {
  test(`${mode} shows progress and cannot be dismissed while storage commits`, async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript(() => {
      const original = IDBDatabase.prototype.transaction;
      IDBDatabase.prototype.transaction = function (...args: Parameters<typeof original>) {
        const tx = original.apply(this, args);
        const gate = window as typeof window & { holdImportCommit?: boolean };
        if (gate.holdImportCommit && tx.mode === "readwrite" && tx.objectStoreNames.contains("items")) {
          const keepAlive = () => {
            if (!gate.holdImportCommit) return;
            const request = tx.objectStore("items").count();
            request.onsuccess = keepAlive;
          };
          keepAlive();
        }
        return tx;
      };
    });
    await page.goto("/settings#backup-heading");
    const items = Array.from({ length: 205 }, (_, index) => ({
      id: `progress-${index}`, type: "note", title: "", content: `Imported ${index}`,
      tagIds: [], collectionIds: [], createdAt: 1, updatedAt: 2,
      ...(index === 0 ? { deletedAt: 3 } : {}),
    }));
    const backup = { format: "keepall", version: 7, exportedAt: 50, items,
      tags: [], collections: [], assets: [], preferences: { pinnedCollectionIds: [] } };
    const input = page.getByRole("region", { name: "Backup", exact: true }).locator('input[accept*="application/json"]');
    await input.setInputFiles({ name: "progress.keepall.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(backup)) });
    const review = page.getByRole("dialog", { name: "Import backup", exact: true });
    await expect(review).toBeVisible();
    if (mode === "replace") {
      await review.getByRole("button", { name: "Replace library", exact: true }).click();
      await expect(page.getByRole("dialog", { name: "Replace library?", exact: true })).toBeVisible();
    }
    await page.evaluate(() => {
      (window as typeof window & { holdImportCommit?: boolean }).holdImportCommit = true;
    });
    await page.getByRole("dialog").getByRole("button", { name: mode === "merge" ? "Merge" : "Confirm replacement", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: mode === "merge" ? "Merging backup" : "Restoring library", exact: true });
    await expect(dialog.getByRole("progressbar")).toBeVisible();
    await expect(dialog).toContainText("Keep this tab open");
    await expect(dialog.getByRole("button", { name: "Cancel import", exact: true })).toBeEnabled();
    await expect(dialog.getByRole("button", { name: "Close", exact: true })).toBeDisabled();
    await expect(dialog).toContainText("Saving library");
    await page.mouse.click(8, 8);
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`${mode}-progress-desktop.png`) });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(dialog.getByRole("progressbar")).toBeInViewport();
    await page.mouse.click(8, 8);
    await expect(dialog).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`${mode}-progress-mobile.png`) });
    await page.evaluate(() => {
      (window as typeof window & { holdImportCommit?: boolean }).holdImportCommit = false;
    });
    await expect(dialog).toBeHidden();
    await expect(page.locator('div.sr-only[role="status"][aria-atomic="true"]')).toContainText(mode === "merge" ? "Merged: 205 added" : "Library replaced from backup");
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/");
    await expect(page.getByRole("listitem", { name: "Imported 99", exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("listitem", { name: "Imported 99", exact: true })).toBeVisible();
    expect(errors).toEqual([]);
  });
}
