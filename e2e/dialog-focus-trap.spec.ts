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
async function expectTabTrapped(page: Page, dialog: Locator, first?: Locator, last?: Locator) {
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
    const found = Array.from(element.querySelectorAll<HTMLElement>(focusable)).filter((candidate) =>
      candidate.tabIndex >= 0 && !candidate.matches(":disabled") && !candidate.closest("[inert]")
      && candidate.checkVisibility({ visibilityProperty: true }));
    found[0]?.setAttribute("data-trap-first", "");
    found.at(-1)?.setAttribute("data-trap-last", "");
    return found.length;
  });
  expect(stops).toBeGreaterThan(1);
  // Let the popup's initial focus land first, so it cannot pull focus back after the checks start.
  await expect.poll(() => dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  first ??= dialog.locator("[data-trap-first]");
  last ??= dialog.locator("[data-trap-last]");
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

// Drawers share Dialog's trap through the Drawer wrapper (src/components/ui/primitives/drawer.tsx).
for (const language of ["en", "ar"]) {
  for (const width of [1280, 390]) {
    test.describe(`drawers at ${width}px in ${language}`, () => {
      test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width, height: 844 });
        await page.evaluate((value) => localStorage.setItem("keepall-language-v1", value), language);
        await page.reload();
        await expect(page.locator("html")).toHaveAttribute("dir", language === "ar" ? "rtl" : "ltr");
        await expect(page.locator('[data-item-id="note"]')).toBeVisible();
        // On a phone the library opens with its sidebar dialog showing; close it to reach the cards.
        const sidebar = page.locator('[role="dialog"]').filter({ has: page.locator("nav") });
        if (await sidebar.isVisible()) {
          await expectTabTrapped(page, sidebar);
          await page.keyboard.press("Escape");
          await expect(sidebar).toBeHidden();
        }
      });

      test("capture drawer keeps Tab inside", async ({ page }) => {
        await page.keyboard.press("Alt+k");
        const drawer = page.locator(".ui-drawer-popup");
        // The drawer focuses its field once its content has settled; count its stops after that.
        await expect(drawer.locator("textarea").first()).toBeFocused();
        await expectTabTrapped(page, drawer);
      });

      test("item organizer drawer keeps Tab inside", async ({ page }) => {
        const note = page.locator('[data-item-id="note"]');
        await note.hover();
        await note.locator("[data-item-actions]").first().click();
        await page.getByRole("menuitem", { name: language === "ar" ? "تنظيم" : "Organize", exact: true }).click();
        await expectTabTrapped(page, page.locator(".ui-drawer-popup"));
      });
    });
  }
}

test("Save as menu inside the capture drawer still closes on Tab and keeps focus in the drawer", async ({ page }) => {
  await page.keyboard.press("Alt+k");
  const capture = page.getByRole("dialog", { name: "Save to Keepall" });
  await capture.getByRole("textbox", { name: "Link, note, or image", exact: true }).fill("https://example.com/page");
  await capture.getByRole("button", { name: "Change type", exact: true }).click();
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("menu")).toBeHidden();
  await expect.poll(() => page.evaluate(() => Boolean(document.activeElement?.closest(".ui-drawer-popup")))).toBe(true);
});

test("design site mobile navigation drawer keeps Tab inside", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/design");
  await page.getByRole("button", { name: "Open navigation", exact: true }).click();
  await expectTabTrapped(page, page.getByRole("dialog", { name: "Pages", exact: true }));
});

test("design site drawer demos keep Tab inside", async ({ page }) => {
  await page.goto("/design/side-drawer");
  await page.getByRole("button", { name: "Organize", exact: true }).first().click();
  await expectTabTrapped(page, page.getByRole("dialog").filter({ visible: true }).last());
});

test("a drawer held open in a container leaves Tab alone and takes no focus", async ({ page }) => {
  await page.goto("/design/side-drawer");
  const held = page.locator(".ui-drawer-popup");
  await expect(held).toHaveCount(2);
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
  // The design site makes held-open drawers inert; lift that so Tab can reach one, as a page without InlineLayer would.
  await page.evaluate(() => document.querySelectorAll("[inert]").forEach((element) => element.removeAttribute("inert")));
  // The box is aria-hidden, so find Done, the last control, by its place rather than its role.
  const done = held.first().locator("footer button");
  await done.focus();
  await page.keyboard.press("Tab");
  await expect.poll(() => page.evaluate(() => Boolean(document.activeElement?.closest(".ui-drawer-popup")))).toBe(false);
  await expect(held).toHaveCount(2);
});
