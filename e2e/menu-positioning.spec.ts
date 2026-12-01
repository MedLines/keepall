import { expect, test, type Locator, type Page } from "@playwright/test";

test.use({ serviceWorkers: "block" });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
  // Seed only this test's disposable browser database.
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const tx = db.transaction(["items", "collections", "tags"], "readwrite");
    for (let index = 0; index < 30; index++) {
      const suffix = String(index).padStart(2, "0");
      tx.objectStore("collections").put({ id: `c${index}`, name: `Collection ${suffix}`, createdAt: 1, pinnedItemIds: [] });
      tx.objectStore("tags").put({ id: `t${index}`, name: `Tag ${suffix}`, createdAt: 1 });
    }
    tx.objectStore("items").put({ id: "note", type: "note", title: "Menu reference", content: "A saved reference.", tagIds: [], collectionIds: [], createdAt: 1, updatedAt: 1 });
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  });
  await page.reload();
});

async function expectSameBounds(locator: Locator, before: NonNullable<Awaited<ReturnType<Locator["boundingBox"]>>>) {
  await expect(async () => {
    const after = (await locator.boundingBox())!;
    for (const key of ["x", "y", "width", "height"] as const) {
      expect(Math.abs(after[key] - before[key]), key).toBeLessThanOrEqual(1);
    }
  }).toPass({ timeout: 3000 });
}

test("full item action menus use the available viewport without unnecessary scrolling", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 917 });
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>(resolve => { const request = indexedDB.open("keepall"); request.onsuccess = () => resolve(request.result); });
    const tx = db.transaction("items", "readwrite");
    tx.objectStore("items").put({ id: "note", type: "link", title: "Menu reference", url: "https://example.test/reference", previewStatus: "ready", previewTitle: "Saved preview", previewRetry: "none", tagIds: [], collectionIds: ["c0"], createdAt: 1, updatedAt: 1 });
    await new Promise<void>((resolve, reject) => { tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); });
    db.close();
  });
  await page.goto("/?collection=c0");
  await expect(page.getByRole("heading", { name: "Collection 00", exact: true })).toBeVisible();
  const card = page.locator('[data-item-id="note"]');
  await card.click({ button: "right", position: { x: 30, y: 35 } });
  const popup = page.getByRole("menu", { name: "Actions for Menu reference", exact: true });
  await expect(popup.getByRole("menuitem", { name: "Refresh preview", exact: true })).toBeVisible();
  await expect(popup.getByRole("menuitem", { name: "Pin", exact: true })).toBeVisible();
  await expect(popup.getByRole("menuitem", { name: "Move to Trash", exact: true })).toBeVisible();
  expect(await popup.evaluate(node => {
    const scroll = node.querySelector(".row-action-scroll") ?? node;
    return scroll.scrollHeight - scroll.clientHeight;
  })).toBeLessThanOrEqual(1);
  await expect(popup.getByRole("menuitem", { name: "Move to Trash", exact: true })).toBeInViewport({ ratio: 1 });
  await expect(popup.locator(".row-action-scroll")).toHaveCSS("scrollbar-width", "none");
  expect(await popup.getByRole("menuitem", { name: "Refresh preview", exact: true }).evaluate(node => {
    const row = node.getBoundingClientRect();
    const content = node.parentElement!.getBoundingClientRect();
    return Math.abs(row.width - content.width);
  })).toBeLessThanOrEqual(1);
  await popup.screenshot({ path: testInfo.outputPath("item-actions-desktop.png") });
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 900, height: 360 });
  await card.click({ button: "right", position: { x: 30, y: 35 } });
  const bounds = (await popup.boundingBox())!;
  expect(bounds.y).toBeGreaterThanOrEqual(8);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(352);
  const scroll = popup.locator(".row-action-scroll");
  await expect(scroll).toHaveCount(1);
  expect(await scroll.evaluate(node => node.scrollHeight > node.clientHeight)).toBe(true);
  expect(await scroll.evaluate(node => {
    const parent = node.parentElement!.getBoundingClientRect();
    const box = node.getBoundingClientRect();
    return box.left > parent.left && box.right < parent.right && box.top > parent.top && box.bottom < parent.bottom;
  })).toBe(true);
  await page.keyboard.press("End");
  await expect(popup.getByRole("menuitem", { name: "Move to Trash", exact: true })).toBeFocused();
  await expect(popup.getByRole("menuitem", { name: "Move to Trash", exact: true })).toBeInViewport({ ratio: 1 });
  await popup.screenshot({ path: testInfo.outputPath("item-actions-short-viewport.png") });
});

for (const kind of ["Tags", "Collections"] as const) {
  for (const entry of ["button", "context"] as const) {
    test(`${kind} ${entry} submenu stays anchored while filtering and scrolling`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: 1440, height: 1200 });
      const card = page.locator('[data-item-id="note"]');
      if (entry === "button") {
        await card.hover();
        await card.getByRole("button", { name: "Actions for Menu reference", exact: true }).click();
      } else {
        await card.click({ button: "right", position: { x: 30, y: 35 } });
      }
      const trigger = page.getByRole("menuitem", { name: kind, exact: true });
      await trigger.hover();
      const popup = page.getByRole("menu", { name: kind, exact: true });
      const search = popup.getByRole("textbox");
      await expect(search).toBeFocused();
      const before = (await popup.boundingBox())!;
      const inputBefore = (await search.boundingBox())!;
      expect(before.height).toBeLessThanOrEqual(360);
      expect(Math.abs(before.y - (await trigger.boundingBox())!.y)).toBeLessThanOrEqual(8);
      const results = popup.locator('[data-slot="scroll-area-viewport"]');
      await expect(results).toHaveCSS("scrollbar-gutter", "auto");
      expect(await results.evaluate(element => element.scrollHeight > element.clientHeight)).toBe(true);
      const prefix = kind === "Tags" ? "Tag" : "Collection";
      for (const query of [`${prefix} 29`, "A new destination", ""]) {
        await search.fill(query);
        await expectSameBounds(popup, before);
        await expectSameBounds(search, inputBefore);
      }
      await search.press("ArrowUp");
      const last = popup.getByRole(kind === "Tags" ? "menuitemcheckbox" : "menuitemradio", { name: `${prefix} 29`, exact: true });
      await expect(last).toBeFocused();
      await expect(last).toBeInViewport();
      expect(await results.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
      await expectSameBounds(popup, before);
      await page.screenshot({ path: testInfo.outputPath("anchored-menu.png") });
    });
  }
}

for (const viewport of [{ width: 320, height: 640 }, { width: 900, height: 480 }]) {
  test(`submenus stay stable inside ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/?view=list");
    const closeNavigation = page.getByRole("button", { name: "Close navigation", exact: true });
    if (await closeNavigation.isVisible()) await closeNavigation.click();
    const card = page.locator('[data-item-id="note"]');
    await card.click({ button: "right", position: { x: 30, y: 35 } });
    await page.getByRole("menuitem", { name: "Collections", exact: true }).click();
    const popup = page.getByRole("menu", { name: "Collections", exact: true });
    await expect(popup.getByRole("textbox")).toBeFocused();
    const before = (await popup.boundingBox())!;
    expect(before.x).toBeGreaterThanOrEqual(0);
    expect(before.y).toBeGreaterThanOrEqual(0);
    expect(before.x + before.width).toBeLessThanOrEqual(viewport.width);
    expect(before.y + before.height).toBeLessThanOrEqual(viewport.height);
    await popup.getByRole("textbox").fill("Collection 29");
    await expectSameBounds(popup, before);
  });
}

for (const kind of ["collection", "tag"] as const) {
  test(`capture ${kind} browser keeps the search in place`, async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 560 });
    await page.getByRole("button", { name: "Save item", exact: true }).click();
    const capture = page.getByRole("dialog", { name: "Save to Keepall" });
    await capture.getByRole("button", { name: `Browse all ${kind}s` }).click();
    const chooser = page.getByRole("dialog", { name: `Choose a ${kind}` });
    const search = chooser.getByRole("searchbox");
    const before = (await chooser.boundingBox())!;
    const inputBefore = (await search.boundingBox())!;
    for (const query of [kind === "tag" ? "Tag 29" : "Collection 29", "No matching name", ""]) {
      await search.fill(query);
      await expectSameBounds(chooser, before);
      await expectSameBounds(search, inputBefore);
    }
  });
}

test("organizer choices filter inline and the full picker stays stable", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 560 });
  await page.goto("/items/note");
  await page.getByRole("button", { name: "Organize", exact: true }).click();
  const drawer = page.getByRole("dialog", { name: "Organize Menu reference" });
  const field = drawer.getByRole("textbox", { name: "Add tag", exact: true });
  await field.fill("Tag");
  const before = (await field.boundingBox())!;
  await field.fill("Tag 29");
  await expectSameBounds(field, before);
  await expect(drawer.getByRole("button", { name: "Tag 29", exact: true })).toBeInViewport();
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await drawer.getByRole("button", { name: "Browse all tags" }).click();
  const picker = page.getByRole("dialog", { name: "Choose a tag" });
  const bounds = (await picker.boundingBox())!;
  await picker.getByRole("searchbox", { name: "Search tags" }).fill("Tag 29");
  await expectSameBounds(picker, bounds);
  await picker.getByRole("button", { name: "Tag 29", exact: true }).click();
  await expect(drawer.getByRole("button", { name: "Remove tag Tag 29" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("compact-organizer.png") });
});

type OpeningFrame = { x: number; y: number; right: number; bottom: number; side: string | null; align: string | null; transform: string };

// Every animation frame from the press until the popup settles: its painted box (opening transform included).
async function traceOpening(page: Page, trigger: Locator, press: () => Promise<void>) {
  await trigger.waitFor();
  const frames = trigger.evaluate(() => new Promise<OpeningFrame[]>(resolve => {
    const frames: OpeningFrame[] = [];
    const start = performance.now();
    const step = () => {
      const popup = [...document.querySelectorAll<HTMLElement>(".ui-menu-popup[data-open]:not([data-ending-style])")].pop();
      if (popup?.offsetWidth) {
        const box = popup.getBoundingClientRect();
        frames.push({ x: box.x, y: box.y, right: box.right, bottom: box.bottom, side: popup.getAttribute("data-side"), align: popup.getAttribute("data-align"), transform: getComputedStyle(popup).transform });
      }
      if (performance.now() - start < 700) requestAnimationFrame(step);
      else resolve(frames);
    };
    requestAnimationFrame(step);
  }));
  await press();
  return frames;
}

// The corner that touches the trigger: the trigger-facing edge and the aligned edge (logical, so mirrored in RTL).
function anchoredCorner(frame: OpeningFrame, rtl: boolean) {
  const vertical = frame.side === "top" || frame.side === "bottom";
  const atStart = (frame.align === "start") !== rtl;
  return {
    x: vertical ? (frame.align === "center" ? (frame.x + frame.right) / 2 : atStart ? frame.x : frame.right) : frame.side === "right" ? frame.x : frame.right,
    y: !vertical ? (frame.align === "center" ? (frame.y + frame.bottom) / 2 : frame.align === "start" ? frame.y : frame.bottom) : frame.side === "bottom" ? frame.y : frame.bottom,
  };
}

async function expectOpensInPlace(page: Page, name: string, trigger: Locator, press: () => Promise<void>) {
  const rtl = await page.evaluate(() => document.documentElement.dir === "rtl");
  const frames = await traceOpening(page, trigger, press);
  expect(frames.length, `${name}: frames`).toBeGreaterThan(5);
  expect(frames.some(frame => frame.transform !== "none"), `${name}: the opening animation ran`).toBe(true);
  const rest = frames.at(-1)!;
  expect(rest.transform, `${name}: settled`).toBe("none");
  const restCorner = anchoredCorner(rest, rtl);
  const drift = Math.max(...frames.map(frame => {
    const corner = anchoredCorner(frame, rtl);
    return Math.hypot(corner.x - restCorner.x, corner.y - restCorner.y);
  }));
  expect(drift, `${name} (${rest.side}/${rest.align}): the corner at the trigger moved while opening`).toBeLessThanOrEqual(0.25);
  await page.keyboard.press("Escape");
  await expect(page.locator(".ui-menu-popup[data-open]")).toHaveCount(0);
}

test("selects and menus open in place: the corner at the trigger stays put while they animate open", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const language of ["en", "ar"]) {
    await page.evaluate(value => localStorage.setItem("keepall-language-v1", value), language);
    await page.goto("/");
    const card = page.locator('[data-item-id="note"]');
    await expect(card).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("dir", language === "ar" ? "rtl" : "ltr");
    const sort = page.getByRole("combobox", { name: language === "ar" ? /^ترتيب المكتبة:/ : /^Sort library:/ });
    await expectOpensInPlace(page, `${language} sort select`, sort, () => sort.click());
    const trash = page.getByRole("button", { name: language === "ar" ? "إجراءات سلة المهملات" : "Trash actions", exact: true });
    await expectOpensInPlace(page, `${language} trash actions menu`, trash, () => trash.click());
    await expectOpensInPlace(page, `${language} item context menu`, card, () => card.click({ button: "right", position: { x: 30, y: 35 } }));
  }
  await page.evaluate(() => localStorage.setItem("keepall-language-v1", "en"));
  await page.goto("/settings");
  const language = page.getByRole("combobox", { name: /^Language/ });
  await expectOpensInPlace(page, "settings language select", language, () => language.click());
});
