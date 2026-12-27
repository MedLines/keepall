import { expect, test, type Page } from "@playwright/test";
import { jumpPalette, openJumpPalette } from "./jump-palette";

test.use({ serviceWorkers: "block" });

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
      const transaction = db.transaction(["items", "tags", "collections", "preferences"], "readwrite");
      const base = { tagIds: [], collectionIds: [], createdAt: 1, updatedAt: 1 };
      transaction.objectStore("items").put({ ...base, id: "note", type: "note", title: "Note", content: "Note body" });
      transaction.objectStore("items").put({ ...base, id: "link", type: "link", title: "Link", url: "https://example.com", noteContent: "", previewTitle: "", previewDescription: "", previewStatus: "ready", previewRetry: "none", previewAttemptedAt: 1, previewImageUrl: "", previewAssetId: null });
      transaction.objectStore("items").put({ ...base, id: "image", type: "image", title: "Image", assetIds: ["missing"], caption: "", sourceUrl: "" });
      transaction.objectStore("items").put({ ...base, id: "video", type: "video", title: "Video", assetId: "missing", sourceFileName: "clip.mp4", noteContent: "" });
      transaction.objectStore("items").put({ ...base, id: "trashed", type: "note", title: "Trashed note", content: "Keep in Trash", deletedAt: 2 });
      transaction.objectStore("collections").put({ id: "folder", name: "Folder", createdAt: 1, pinnedItemIds: [] });
      // Pinned, so the folder has a sidebar row with its actions menu.
      transaction.objectStore("preferences").put({ id: "library", pinnedCollectionIds: ["folder"] });
      transaction.objectStore("tags").put({ id: "tag", name: "Research", createdAt: 1 });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
  });
  await page.reload();
});

async function verifyAndCancel(page: Page, action: string) {
  const dialog = page.getByRole("dialog");
  const cancel = dialog.getByRole("button", { name: "Cancel", exact: true });
  const confirm = dialog.getByRole("button", { name: action, exact: true });
  await expect(cancel).toBeVisible();
  await expect(confirm).toBeVisible();
  const bounds = await dialog.evaluate((element, action) => {
    const buttons = Array.from(element.querySelectorAll("button"));
    return ["Cancel", action].map((label) => {
      const rect = buttons.find((button) => button.textContent?.trim() === label)!.getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width };
    });
  }, action);
  expect(bounds[0].x + bounds[0].width).toBeLessThanOrEqual(bounds[1].x);
  expect(bounds[0].y).toBe(bounds[1].y);
  await expect(cancel).toBeInViewport();
  await expect(confirm).toBeInViewport();
  await cancel.focus();
  await page.keyboard.press("Tab");
  await expect(confirm).toBeFocused();
  await cancel.click();
  await expect(dialog).toBeHidden();
}

async function bulkAction(page: Page, action: string) {
  const bulk = page.getByRole("region", { name: "Bulk actions" });
  const menu = bulk.getByRole("button", { name: /Selection actions:/ });
  if (await menu.isVisible()) {
    await menu.click();
    await page.getByRole("menuitem", { name: action, exact: true }).click();
  } else {
    await bulk.getByRole("button", { name: action, exact: true }).click();
  }
}

test("cards, bulk actions, folders, tags, and Trash share the same confirmation order", async ({ page }) => {
  const note = page.locator('[data-item-id="note"]');
  for (const layout of ["Grid", "List"]) {
    await page.getByRole("button", { name: `${layout} view` }).click();
    await expect(page.getByRole("button", { name: `${layout} view` })).toHaveAttribute("aria-pressed", "true");
    for (const entry of ["menu", "context"]) {
      if (entry === "context") await note.click({ button: "right" });
      else {
        await note.hover();
        await note.getByRole("button", { name: "Actions for Note", exact: true }).click();
      }
      await page.getByRole("menuitem", { name: "Move to Trash", exact: true }).click();
      // A single library card moves at once and offers Undo instead of a confirmation (1de298e).
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(note).toHaveCount(0);
      await page.getByRole("button", { name: /^Undo moving/ }).click();
      await expect(note).toBeVisible();
    }
    await note.hover();
    await note.locator("label:has([data-selection-indicator])").click();
    const bulk = page.getByRole("region", { name: "Bulk actions" });
    await bulkAction(page, "Move to Trash");
    await verifyAndCancel(page, "Move to Trash");
    await expect(bulk).toContainText("1 selected");
    await bulkAction(page, "Deselect all");
  }
  // A click while the previous menu is still fading out only dismisses that menu.
  await expect(page.getByRole("menu")).toHaveCount(0);
  await page.getByRole("button", { name: "Folder actions", exact: true }).click();
  await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
  await verifyAndCancel(page, "Delete collection");
  await expect(page.getByRole("button", { name: "Folder actions", exact: true })).toBeAttached();
  // Tags have no sidebar rows; the jump palette's preview pane deletes them.
  const palette = await openJumpPalette(page, "Tags");
  await expect(palette.getByRole("heading", { name: "#Research", exact: true })).toBeVisible();
  await palette.getByRole("button", { name: "Delete", exact: true }).click();
  await verifyAndCancel(page, "Delete tag");
  await openJumpPalette(page, "Tags");
  await expect(jumpPalette(page).getByRole("option", { name: /^Research/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(jumpPalette(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Trash", exact: true }).click();
  const trashed = page.locator('[data-item-id="trashed"]');
  await trashed.getByRole("button", { name: "Delete permanently", exact: true }).click();
  await verifyAndCancel(page, "Delete permanently");
  await trashed.hover();
  await trashed.locator("label:has([data-selection-indicator])").click();
  await bulkAction(page, "Delete permanently");
  await verifyAndCancel(page, "Delete permanently");
  await bulkAction(page, "Deselect all");
  await page.getByRole("button", { name: "Empty Trash", exact: true }).click();
  await verifyAndCancel(page, "Empty Trash");
  await expect(trashed).toBeVisible();
});

test("all full item views use Cancel on the left on desktop and mobile", async ({ page }) => {
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 800 });
    for (const id of ["note", "link", "image", "video"]) {
      await page.goto(`/items/${id}?from=%2F`);
      await page.getByRole("button", { name: /Move (?:note|link|item) to Trash|^Move to Trash$/ }).click();
      await verifyAndCancel(page, "Move to Trash");
    }
  }
});
