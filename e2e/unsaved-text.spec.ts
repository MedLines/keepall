import { expect, test, type Page } from "@playwright/test";

test.use({ serviceWorkers: "block" });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("keepall-shell-panel-open", "closed"));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
  // Fixtures only enter this test's disposable browser database.
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("items", "readwrite");
      tx.objectStore("items").put({ id: "draft-note", type: "note", title: "Draft note", content: "Stored text", format: "plain", collectionIds: [], tagIds: [], createdAt: 1, updatedAt: 1 });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  });
  await page.reload();
  await expect(page.locator('[data-item-id="draft-note"]')).toBeVisible();
});

function storedText(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const item = await new Promise<{ content: string }>((resolve, reject) => {
      const request = db.transaction("items").objectStore("items").get("draft-note");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return item.content;
  });
}

async function openNote(page: Page) {
  await page.locator('[data-item-id="draft-note"]').focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Full item view", exact: true })).toBeVisible();
  // By attribute: an open editor hides the viewer from roles.
  const viewer = page.locator("[data-item-route-viewer]");
  await expect(page).toHaveURL(/\/items\/draft-note/);
  return viewer;
}

async function openEditor(page: Page) {
  const viewer = await openNote(page);
  await viewer.getByRole("button", { name: "Edit note", exact: true }).click();
  const editor = page.getByRole("dialog", { name: "Edit note", exact: true });
  const content = editor.getByLabel("Note content");
  await expect(content).toHaveValue("Stored text");
  return { viewer, editor, content };
}

async function typeInto(content: ReturnType<Page["getByLabel"]>) {
  await content.click();
  await content.press("ControlOrMeta+End");
  await content.pressSequentially(" and more");
  await expect(content).toHaveValue("Stored text and more");
}

const question = (page: Page) => page.getByRole("dialog", { name: "Discard unsaved changes?", exact: true });

/** The library is back and usable: nothing of the item, its editor or the question is left over it. */
async function expectLibrary(page: Page) {
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator('[data-item-id="draft-note"]')).toBeVisible();
  await expect(page.locator("#route-content")).toHaveJSProperty("inert", false);
  await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
}

for (const width of [390, 1280]) {
  test.describe(`at ${width}px`, () => {
    test.use({ viewport: { width, height: 844 } });

    test("Back asks about an edited note, and staying keeps the text, focus and address", async ({ page }) => {
      const { viewer, editor, content } = await openEditor(page);
      await typeInto(content);
      const address = page.url();
      const entries = await page.evaluate(() => history.length);
      for (const answer of ["Keep editing", "Close"]) {
        await page.goBack();
        await expect(question(page).getByRole("button", { name: "Keep editing", exact: true })).toBeFocused();
        await question(page).getByRole("button", { name: answer, exact: true }).click();
        await expect(question(page)).toHaveCount(0);
        await expect(content).toHaveValue("Stored text and more");
        await expect(content).toBeFocused();
        await expect(page).toHaveURL(address);
        await expect(viewer).toBeVisible();
      }
      expect(await page.evaluate(() => history.length)).toBe(entries);
      await editor.getByRole("button", { name: "Save note", exact: true }).click();
      await expect(editor).toHaveCount(0);
      expect(await storedText(page)).toBe("Stored text and more");
      // Saved, so Back leaves at once again.
      await page.goBack();
      await expectLibrary(page);
    });

    test("Back then discard shows the library once, and Forward still opens the note", async ({ page }) => {
      const { viewer, content } = await openEditor(page);
      await typeInto(content);
      await page.goBack();
      await question(page).getByRole("button", { name: "Discard changes", exact: true }).click();
      await expectLibrary(page);
      expect(await storedText(page)).toBe("Stored text");
      await page.goForward();
      await expect(viewer).toBeVisible();
      await expect(viewer).toContainText("Stored text");
      await expect(page.getByRole("dialog", { name: "Edit note", exact: true })).toHaveCount(0);
      await page.goBack();
      await expectLibrary(page);
    });

    test("two quick Backs ask once and go nowhere", async ({ page }) => {
      const { viewer, content } = await openEditor(page);
      await typeInto(content);
      const address = page.url();
      await page.evaluate(() => { history.back(); setTimeout(() => history.back(), 0); });
      await expect(question(page)).toHaveCount(1);
      await question(page).getByRole("button", { name: "Keep editing", exact: true }).click();
      await expect(content).toHaveValue("Stored text and more");
      await expect(page).toHaveURL(address);
      await expect(viewer).toBeVisible();
    });

    test("Back with an unchanged editor leaves without a question or an extra history entry", async ({ page }) => {
      const { viewer, content } = await openEditor(page);
      const entries = await page.evaluate(() => history.length);
      await typeInto(content);
      await content.fill("Stored text");
      expect(await page.evaluate(() => history.length)).toBe(entries);
      await page.goBack();
      await expectLibrary(page);
      expect(await page.evaluate(() => history.length)).toBe(entries);
      await page.goForward();
      await expect(viewer).toBeVisible();
    });

    // The key can still land on the item for a moment after the editor opens, before focus moves into it.
    for (const target of ["editor", "item"] as const) {
      test(`Escape on the ${target} asks about its changes, then closes only the editor`, async ({ page }) => {
        const { viewer, editor, content } = await openEditor(page);
        const pressEscape = () => target === "editor"
          ? page.keyboard.press("Escape")
          : viewer.dispatchEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
        await typeInto(content);
        await pressEscape();
        await question(page).getByRole("button", { name: "Keep editing", exact: true }).click();
        await expect(question(page)).toHaveCount(0);
        await expect(content).toHaveValue("Stored text and more");
        await pressEscape();
        await question(page).getByRole("button", { name: "Discard changes", exact: true }).click();
        await expect(editor).toHaveCount(0);
        await expect(page).toHaveURL(/\/items\/draft-note/);
        await expect(viewer).toContainText("Stored text");
        await expect(viewer).not.toContainText("and more");
        expect(await storedText(page)).toBe("Stored text");
        // With no dialog left, Escape leaves the item.
        await expect(page.getByRole("dialog", { name: "Full item view", exact: true })).toBeVisible();
        await page.keyboard.press("Escape");
        await expectLibrary(page);
      });
    }

    test("reload asks only while the note has unsaved changes", async ({ page }) => {
      const { editor, content } = await openEditor(page);
      const asked: string[] = [];
      page.on("dialog", (dialog) => { asked.push(dialog.type()); void dialog.dismiss(); });
      await typeInto(content);
      await page.evaluate(() => { setTimeout(() => location.reload(), 0); });
      await expect.poll(() => asked).toEqual(["beforeunload"]);
      await expect(content).toHaveValue("Stored text and more");
      await editor.getByRole("button", { name: "Save note", exact: true }).click();
      await expect(editor).toHaveCount(0);
      await page.reload();
      await expect(page.getByRole("heading", { name: "Draft note", exact: true })).toBeVisible();
      expect(asked).toEqual(["beforeunload"]);
    });

    test("Back asks about an unsaved capture, then closes it and goes back", async ({ page }) => {
      await page.evaluate(() => history.pushState(null, "", "/?type=note"));
      await expect(page).toHaveURL(/type=note/);
      await page.locator("body").press("Alt+k");
      const drawer = page.getByRole("dialog", { name: "Save to Keepall", exact: true });
      const input = drawer.getByLabel("Link, note, or image");
      await expect(input).toBeEnabled();
      await input.fill("A thought");
      await page.goBack();
      await question(page).getByRole("button", { name: "Keep editing", exact: true }).click();
      await expect(input).toHaveValue("A thought");
      await expect(input).toBeFocused();
      await expect(page).toHaveURL(/type=note/);
      await page.goBack();
      await question(page).getByRole("button", { name: "Discard changes", exact: true }).click();
      await expectLibrary(page);
    });
  });
}

// Firefox can leave a history trip unreported when a second Back comes a few milliseconds after the first.
for (const gap of [3, 5, 8, 12]) {
  test(`two Backs ${gap} ms apart don't leave Back and Forward stuck`, async ({ page }) => {
    const { viewer, editor, content } = await openEditor(page);
    const twoBacks = () => page.evaluate((wait) => { history.back(); setTimeout(() => history.back(), wait); }, gap);
    await typeInto(content);
    await twoBacks();
    await question(page).getByRole("button", { name: "Keep editing", exact: true }).click();
    await expect(page).toHaveURL(/\/items\/draft-note/);
    await editor.getByRole("button", { name: "Save note", exact: true }).click();
    await expect(editor).toHaveCount(0);
    await page.goBack();
    await expectLibrary(page);
    await page.goForward();
    await expect(viewer).toBeVisible();

    await viewer.getByRole("button", { name: "Edit note", exact: true }).click();
    await content.fill("Dropped");
    await twoBacks();
    await question(page).getByRole("button", { name: "Discard changes", exact: true }).click();
    await expectLibrary(page);
    expect(await storedText(page)).toBe("Stored text and more");
  });
}

test("Back asks in a browser without the Navigation API", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "navigation", { value: undefined }));
  await page.reload();
  expect(await page.evaluate(() => "navigation" in window && (window as { navigation?: unknown }).navigation === undefined)).toBe(true);
  const { viewer, content } = await openEditor(page);
  await typeInto(content);
  const address = page.url();
  await page.goBack();
  await question(page).getByRole("button", { name: "Keep editing", exact: true }).click();
  await expect(content).toHaveValue("Stored text and more");
  await expect(content).toBeFocused();
  await expect(page).toHaveURL(address);
  await expect(viewer).toBeVisible();
  await page.goBack();
  await question(page).getByRole("button", { name: "Discard changes", exact: true }).click();
  await expectLibrary(page);
});
