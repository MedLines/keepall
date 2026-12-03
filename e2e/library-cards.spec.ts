import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { jumpPalette, jumpTo, openJumpPalette, seedPinnedCollections } from "./jump-palette";

async function expectCardsNotToOverlap(page: Page) {
  await expect(async () => {
    // The masonry measures unmeasured cards in a hidden list (`visibility: hidden`); only laid-out cards count.
    const boxes = await page.locator(".library-card").evaluateAll(nodes => nodes.filter(node => node.checkVisibility({ visibilityProperty: true })).map(node => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return { x, y, width, height };
    }));
    for (let i = 0; i < boxes.length; i++) {
      for (const other of boxes.slice(i + 1)) {
        const box = boxes[i];
        const overlap = box.x < other.x + other.width - 1 && other.x < box.x + box.width - 1
          && box.y < other.y + other.height - 1 && other.y < box.y + box.height - 1;
        expect(overlap).toBe(false);
      }
    }
    for (const box of boxes) {
      const next = boxes.filter(other => Math.abs(other.x - box.x) < 1 && other.y > box.y)
        .sort((a, b) => a.y - b.y)[0];
      if (next) expect(Math.abs(next.y - box.y - box.height - 20)).toBeLessThanOrEqual(1);
    }
  }).toPass({ timeout: 5000 });
}

test.use({ serviceWorkers: "block" });

test.beforeEach(async ({ page }) => {
  await page.route("https://www.google.com/s2/favicons**", route => route.abort());
  await page.goto("/");
  // Below 768px the sidebar opens as a modal dialog that hides the library from the accessibility tree.
  await expect(page.getByRole("heading", { name: "Start your library", exact: true, includeHidden: true })).toBeVisible();
  // This database belongs to Playwright's disposable browser context.
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const canvas = document.createElement("canvas");
    canvas.width = 600;
    canvas.height = 240;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "oklch(0.916042316 0.016354056 172.616843475)";
    context.fillRect(0, 0, 600, 240);
    const blob = await new Promise<Blob>(resolve => canvas.toBlob(blob => resolve(blob!)));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const base = { createdAt: 1, updatedAt: 1, collectionIds: ["c"], tagIds: ["t"] };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(["items", "assets", "collections", "tags"], "readwrite");
      tx.objectStore("collections").put({ id: "c", name: "UI inspiration", createdAt: 1, pinnedItemIds: [] });
      tx.objectStore("tags").put({ id: "t", name: "minimal", createdAt: 1 });
      tx.objectStore("assets").put({ id: "asset", bytes, mimeType: "image/png", byteLength: bytes.length, contentHash: "fixture", createdAt: 1 });
      tx.objectStore("items").put({ ...base, id: "image", type: "image", title: "Customer support", assetIds: ["asset"], caption: "", sourceUrl: "", createdAt: 4 });
      tx.objectStore("items").put({ ...base, id: "note", type: "note", title: "Design notes", content: "Keep the card quiet.\n\nLet the image lead.", createdAt: 3 });
      const link = { ...base, type: "link", title: "Footer reference", url: "https://example.com/footer", previewTitle: "", previewDescription: "A spacious footer for a portfolio.", previewStatus: "ready", previewRetry: "none", previewAttemptedAt: 1, previewImageUrl: "", previewAssetId: "asset" };
      tx.objectStore("items").put({ ...link, id: "link", createdAt: 2 });
      tx.objectStore("items").put({ ...link, id: "fallback", title: "", url: "https://example.com/fallback", previewAssetId: null });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  });
  await page.reload();
});

test("note page shows organization and keeps changes after reload", { tag: "@smoke" }, async ({ page }, testInfo) => {
  await page.goto("/items/note");
  await expect(page.getByRole("heading", { level: 1, name: "Design notes" })).toBeVisible();
  const details = page.getByRole("complementary", { name: "Note details" });
  await expect(details.getByRole("link", { name: "UI inspiration" })).toHaveAttribute("href", "/?collection=c");
  await expect(details.getByRole("link", { name: "minimal" })).toHaveAttribute("href", "/?tag=t");

  await page.getByRole("button", { name: "Organize" }).click();
  await page.getByRole("textbox", { name: "Add tag" }).fill("writing");
  await page.getByRole("textbox", { name: "Add tag" }).press("Enter");
  await expect(page.getByRole("list", { name: "Selected tags" })).toContainText("writing");
  await page.getByRole("button", { name: "Done" }).click();
  await expect(details.getByRole("link", { name: "writing" })).toBeVisible();
  await page.reload();
  await expect(details.getByRole("link", { name: "writing" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("note-details-desktop.png") });

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("button", { name: "Organize" })).toBeVisible();
  await expect(details).toBeVisible();
  await expect(page.getByText("Let the image lead.")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("note-details-mobile.png"), fullPage: true });

  await page.getByRole("button", { name: "Move note to Trash" }).click();
  await expect(page.getByRole("heading", { name: "Move this note to Trash?" })).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Design notes" })).toBeVisible();
  await page.getByRole("button", { name: "Move note to Trash" }).click();
  await page.getByRole("button", { name: "Move to Trash" }).click();
  await expect(page).toHaveURL(new URL("/", page.url()).href);
  await expect(page.locator(".library-card").filter({ hasText: "Design notes" })).toHaveCount(0);
});

test("open note saves an image between paragraphs and keeps it after reload", async ({ page }, testInfo) => {
  await page.goto("/items/note");
  await page.getByRole("button", { name: "Add image", exact: true }).click();
  const editor = page.getByRole("textbox", { name: "Note content" });
  await editor.evaluate((element: HTMLTextAreaElement) => {
    const cursor = element.value.indexOf("Let the image lead.");
    element.setSelectionRange(cursor, cursor);
  });
  const image = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 2;
    canvas.height = 2;
    canvas.getContext("2d")!.fillRect(0, 0, 2, 2);
    return canvas.toDataURL("image/png").split(",")[1]!;
  });
  await page.getByRole("button", { name: "Add image at cursor" }).click();
  await page.getByLabel("Choose note images").setInputFiles({
    name: "card.png", mimeType: "image/png", buffer: Buffer.from(image, "base64"),
  });
  await expect(editor).toHaveValue(/Keep the card quiet\.\n\n!\[Image\]\(keepall-image:[^)]+\)\n\nLet the image lead\./);
  const images = page.getByRole("region", { name: "Images in this note" });
  await expect(images).toContainText("Image 1");
  await expect(images.locator("img[src^='blob:']")).toBeVisible();
  await expect(images.getByRole("button", { name: "Remove image 1" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("note-editor-with-image.png") });
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(page.getByLabel("Note preview").locator("img[src^='blob:']")).toBeVisible();
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.locator("article img[src^='blob:']")).toBeVisible();
  await expect.poll(() => page.locator("article").locator("p, img").evaluateAll((nodes) =>
    nodes.map((node) => node.tagName === "IMG" ? "image" : node.textContent?.trim()),
  )).toEqual(["Keep the card quiet.", "image", "Let the image lead."]);
  await page.reload();
  await expect(page.locator("article img[src^='blob:']")).toBeVisible();
  await page.getByRole("button", { name: "Edit note" }).click();
  await page.getByRole("region", { name: "Images in this note" }).getByRole("button", { name: "Remove image 1" }).click();
  await expect(page.getByRole("textbox", { name: "Note content" })).not.toHaveValue(/keepall-image:/);
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.locator("article img")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("article img")).toHaveCount(0);
});

test("note editor bounds long content and keeps its footer visible", async ({ page }, testInfo) => {
  await page.goto("/items/note");
  await page.getByRole("button", { name: "Edit note" }).click();
  const editor = page.getByRole("textbox", { name: "Note content" });
  const initialHeight = await editor.evaluate((node) => node.clientHeight);
  await editor.fill(Array.from({ length: 40 }, (_, index) => `Paragraph ${index + 1}: design notes`).join("\n\n"));
  await expect.poll(() => editor.evaluate((node) => node.clientHeight)).toBe(initialHeight);
  const size = await editor.evaluate((node) => ({ height: node.clientHeight, content: node.scrollHeight }));
  expect(size.height).toBe(initialHeight);
  expect(size.content).toBeGreaterThan(size.height);
  await expect(page.getByRole("dialog", { name: "Edit note" }).getByRole("button", { name: "Save note" })).toBeInViewport();
  await page.screenshot({ path: testInfo.outputPath("long-note-editor.png") });
});

test("open link with a personal note can be organized", { tag: "@smoke" }, async ({ page }) => {
  await page.goto("/items/link");
  await expect(page.getByRole("link", { name: "Source link" })).toHaveAttribute("href", "https://example.com/footer");
  await page.getByRole("button", { name: "Organize" }).click();
  await page.getByRole("textbox", { name: "Add tag" }).fill("reference");
  await page.getByRole("textbox", { name: "Add tag" }).press("Enter");
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("complementary", { name: "Link details" }).getByRole("link", { name: "reference" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("complementary", { name: "Link details" }).getByRole("link", { name: "reference" })).toBeVisible();
});

test("saved link preview stays visible while its personal note is added", async ({ page }, testInfo) => {
  const card = page.locator(".library-card").filter({ hasText: "Footer reference" });
  await expect(card.locator(".library-card-media a")).toHaveAttribute("href", "https://example.com/footer");
  const itemRoot = page.locator('[data-item-id="link"]');
  await itemRoot.focus();
  await itemRoot.press("Space");
  await page.getByRole("button", { name: "Open full item" }).click();
  // The full item opens over the library, which stays mounted behind it.
  const viewer = page.getByRole("dialog", { name: "Full item view" });
  await expect(viewer.getByRole("heading", { level: 1, name: "Footer reference" })).toBeVisible();
  await expect(viewer.getByText("A spacious footer for a portfolio.")).toBeVisible();
  await expect(viewer.getByRole("link", { name: "https://example.com/footer", exact: true })).toHaveAttribute("href", "https://example.com/footer");
  await expect(viewer.getByRole("main").locator("img[src^='blob:']")).toBeVisible();
  await viewer.getByRole("button", { name: "Edit details" }).click();
  await page.getByRole("textbox", { name: "My note (optional)" }).fill("The spacing works well here.");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(viewer.getByText("The spacing works well here.")).toBeVisible();
  await expect(viewer.getByRole("main").locator("img[src^='blob:']")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("link-with-preview-and-note.png") });
});

test("tag hover paints one full row with a separate remove highlight", async ({ page }, testInfo) => {
  const card = page.locator(".library-card").first();
  for (const theme of ["light", "dark"]) {
    if (await page.locator("html").getAttribute("data-theme") !== theme) await page.getByRole("button", { name: "Theme", exact: true }).click();
    const trigger = card.getByRole("button", { name: "1 tag" });
    await trigger.click();
    const tags = card.getByRole("list", { name: "Tags" });
    const row = tags.getByRole("listitem");
    const tag = row.getByRole("button", { name: "minimal", exact: true });
    const remove = row.getByRole("button", { name: "Remove tag minimal" });
    await expect(trigger).toHaveCSS("border-radius", "999px");
    await expect(row).toHaveCSS("border-radius", "13px");
    for (const control of [tag, remove]) await expect(control).toHaveCSS("border-radius", "11px");
    if (await page.evaluate(() => CSS.supports("corner-shape", "squircle"))) {
      await expect(trigger).toHaveCSS("corner-shape", "superellipse(1.5)");
      for (const control of [row, tag, remove]) await expect(control).toHaveCSS("corner-shape", /^(squircle|superellipse\(2\))$/);
    }
    await tag.hover();
    await expect(tag).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    const rowFill = await row.evaluate(el => getComputedStyle(el).backgroundColor);
    expect(rowFill).not.toBe("rgba(0, 0, 0, 0)");
    await expect(remove).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await tags.screenshot({ path: testInfo.outputPath(`${theme}-row.png`) });
    await remove.hover();
    await expect(row).toHaveCSS("background-color", rowFill);
    await expect(remove).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await tags.screenshot({ path: testInfo.outputPath(`${theme}-remove.png`) });
    await page.keyboard.press("Escape");
  }
});

test("note card preview swaps with the editor without resizing the modal", async ({ page }) => {
  const card = page.locator(".library-card").filter({ hasText: "Design notes" });
  await card.hover();
  await card.locator("button.library-card-actions").click();
  await page.getByRole("menuitem", { name: "Edit", exact: true }).click();

  const dialog = page.getByRole("dialog", { name: "Edit note" });
  const editor = dialog.getByRole("textbox", { name: "Note content" });
  await editor.fill("# Draft heading");
  await dialog.getByRole("button", { name: "Markdown" }).click();
  await expect(dialog.getByRole("region", { name: "Note preview" })).toHaveCount(0);

  const modalHeight = (await dialog.boundingBox())!.height;
  const editorHeight = (await dialog.locator(".scroll-textarea").boundingBox())!.height;
  expect(editorHeight).toBeGreaterThanOrEqual(160);
  const saveSize = (await dialog.getByRole("button", { name: "Save note" }).boundingBox())!;
  const cancelSize = (await dialog.getByRole("button", { name: "Cancel edit" }).boundingBox())!;
  expect(saveSize.height).toBe(cancelSize.height);
  await dialog.getByRole("group", { name: "Note editor view" }).getByRole("button", { name: "Preview" }).click();
  const preview = dialog.getByRole("region", { name: "Note preview" });
  await expect(editor).toHaveCount(0);
  await expect(preview.getByRole("heading", { name: "Draft heading" })).toBeVisible();
  expect((await dialog.boundingBox())!.height).toBeCloseTo(modalHeight, 0);
  expect((await preview.boundingBox())!.height).toBeCloseTo(editorHeight, 0);

  await dialog.getByRole("group", { name: "Note editor view" }).getByRole("button", { name: "Edit" }).click();
  await expect(editor).toHaveValue("# Draft heading");
});

test("image titles can be cleared and restored without losing grid or list metadata", async ({ page }, testInfo) => {
  const card = page.locator(".library-card").first();
  await expect(card.getByRole("heading", { name: "Customer support" })).toBeVisible();
  await card.hover();
  await card.locator("button.library-card-actions").click();
  await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  let editDialog = page.getByRole("dialog", { name: "Edit image details" });
  await expect(editDialog).toBeVisible();
  await editDialog.getByLabel("Title (optional)").fill("");
  await editDialog.getByRole("button", { name: "Save changes" }).click();
  await expect(editDialog).toBeHidden();
  await expect(card.getByRole("heading")).toHaveCount(0);
  await expect(card.getByRole("button", { name: "1 tag" })).toBeVisible();
  await expect(card.getByRole("button", { name: "UI inspiration", exact: true })).toBeVisible();
  await page.reload();
  await expect(card).toBeVisible();
  await expect(card.getByRole("heading")).toHaveCount(0);
  await expect(card.getByText("Image", { exact: true })).toHaveCount(0);
  await expectCardsNotToOverlap(page);
  await expect(async () => {
    const insets = await page.locator(".library-card").evaluateAll(cards => cards.flatMap(card => {
      const image = card.querySelector(".library-card-media img");
      if (!image) return [];
      return [image.getBoundingClientRect().left - card.getBoundingClientRect().left];
    }));
    for (const inset of insets) expect(inset).toBeCloseTo(8, 0);
  }).toPass();
  await page.screenshot({ path: testInfo.outputPath("untitled-grid.png") });

  await page.getByRole("button", { name: "List view", exact: true }).click();
  const row = page.locator(".library-list-row").first();
  await expect(row.getByRole("link", { name: "Open Image", exact: true })).toHaveCount(2);
  await expect(row.getByRole("link", { name: "Open Image", exact: true }).last()).toBeVisible();
  // List rows always show a title; untitled images fall back to "Image" (2112cc1).
  await expect(row.locator(".library-list-title")).toHaveText("Image");
  await expect(row.getByRole("button", { name: "1 tag", exact: true })).toBeVisible();
  await row.hover();
  await row.locator("button.library-card-actions").click();
  await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  editDialog = page.getByRole("dialog", { name: "Edit image details" });
  await expect(editDialog).toBeVisible();
  await editDialog.getByLabel("Title (optional)").fill("My design reference");
  await editDialog.getByRole("button", { name: "Save changes" }).click();
  await expect(editDialog).toBeHidden();
  await expect(row.getByRole("link", { name: "Open My design reference", exact: true }).last()).toBeVisible();
  await page.reload();
  await expect(row.getByText("My design reference", { exact: true })).toBeVisible();
});

test("bare untitled image cards have no empty footer in either theme", async ({ page }, testInfo) => {
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>(resolve => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("items", "readwrite");
      const store = tx.objectStore("items");
      const request = store.get("image");
      request.onsuccess = () => store.put({ ...request.result, title: "", tagIds: [], collectionIds: [] });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  });
  await page.reload();
  const card = page.locator(".library-card").first();
  for (const theme of ["light", "dark"]) {
    if (await page.locator("html").getAttribute("data-theme") !== theme) {
      await page.getByRole("button", { name: "Theme", exact: true }).click();
    }
    await expect(async () => {
      const outer = (await card.boundingBox())!;
      const picture = (await card.locator("img").boundingBox())!;
      expect(outer.height - picture.height).toBeCloseTo(16, 0);
      expect(picture.y - outer.y).toBeCloseTo(8, 0);
    }).toPass();
    await page.screenshot({ path: testInfo.outputPath(`bare-image-${theme}.png`) });
  }
  const imageLink = card.getByRole("link", { name: "Open Image", exact: true });
  await expect(imageLink).toHaveAttribute("href", /\/items\/image\?from=/);
  await imageLink.click();
  await expect(page).toHaveURL(/\/items\/image\?from=/);
  await page.getByRole("button", { name: "Edit details" }).click();
  const dialog = page.getByRole("dialog", { name: "Edit image details" });
  await dialog.getByLabel("Title (optional)").fill("From the image viewer");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("heading", { name: "From the image viewer" })).toBeVisible();
});

test("multi-image cards show a count and align their overlay controls", async ({ page }, testInfo) => {
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction("items", "readwrite");
      const store = transaction.objectStore("items");
      const request = store.get("image");
      request.onsuccess = () => {
        store.put({ ...request.result, assetIds: ["asset", "asset"] });
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
  });
  await page.reload();

  const card = page.locator(".library-card").filter({
    has: page.getByRole("heading", { name: "Customer support" }),
  });
  await expect(card.getByLabel("2 images")).toBeVisible();
  const count = card.getByLabel("2 images");
  await card.hover();
  const select = card.locator("label:has(input[type=checkbox])");
  const actions = card.locator("button.library-card-actions");
  await expect(select).toBeVisible();
  await expect(actions).toBeVisible();

  const cardBox = (await card.boundingBox())!;
  const mediaBox = (await card.locator(".library-card-media").boundingBox())!;
  const titleBox = (await card.getByRole("heading", { name: "Customer support" }).boundingBox())!;
  const imageBox = (await card.locator(".library-card-media img").boundingBox())!;
  const selectBox = (await select.boundingBox())!;
  const actionsBox = (await actions.boundingBox())!;
  const countBox = (await count.boundingBox())!;
  expect(selectBox.width).toBe(32);
  expect(selectBox.height).toBe(32);
  expect(actionsBox.width).toBe(32);
  expect(actionsBox.height).toBe(32);
  expect(selectBox.x - cardBox.x).toBeCloseTo(22, 0);
  expect(selectBox.y - cardBox.y).toBeCloseTo(22, 0);
  expect(cardBox.x + cardBox.width - actionsBox.x - actionsBox.width).toBeCloseTo(22, 0);
  expect(actionsBox.y - cardBox.y).toBeCloseTo(22, 0);
  expect(cardBox.x + cardBox.width - countBox.x - countBox.width).toBeCloseTo(22, 0);
  expect(mediaBox.y + mediaBox.height - countBox.y - countBox.height).toBeCloseTo(22, 0);
  expect(titleBox.y - imageBox.y - imageBox.height).toBeGreaterThanOrEqual(10);
  await expect(select).toHaveCSS("border-radius", "12px");
  await expect(actions).toHaveCSS("border-radius", "12px");
  await expect(count).toHaveCSS("border-radius", "12px");
  await expect(select.locator('[data-selection-indicator="empty"]')).toBeVisible();
  if (await page.evaluate(() => CSS.supports("corner-shape", "squircle"))) {
    for (const control of [select, actions, count]) {
      await expect(control).toHaveCSS("corner-shape", /^(squircle|superellipse\(2\))$/);
    }
  }
  await card.screenshot({ path: testInfo.outputPath("multi-image-card.png") });
});

test("grid media has one clipping edge and keeps its inset across themes and widths", async ({ page }, testInfo) => {
  const panel = page.locator(".library-panel");
  const card = page.locator(".library-card").first();
  const media = card.locator(".library-card-media");

  await expect(panel).toHaveCSS("border-radius", "32px");
  await expect(card).toHaveCSS("border-radius", "64px");
  await expect(media).toHaveCSS("border-radius", "64px");
  await expect(media).toHaveCSS("border-width", "8px");
  await expect(media).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(media.locator("img")).toHaveCSS("border-radius", "56px");

  for (const width of [1707, 1440, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    if (width < 640) await page.getByRole("button", { name: "Close navigation", exact: true }).click();
    for (const theme of ["light", "dark"]) {
      if (await page.locator("html").getAttribute("data-theme") !== theme) {
        await page.getByRole("button", { name: "Theme", exact: true }).click();
      }
      await expect(async () => {
        const outer = (await card.boundingBox())!;
        const picture = (await media.locator("img").boundingBox())!;
        expect(picture.x - outer.x).toBeCloseTo(8, 0);
        expect(picture.y - outer.y).toBeCloseTo(8, 0);
        expect(outer.x + outer.width - picture.x - picture.width).toBeCloseTo(8, 0);
      }).toPass();
      await card.screenshot({ path: testInfo.outputPath(`card-${width}-${theme}.png`) });
    }
  }

  const supportsSquircles = await page.evaluate(() =>
    CSS.supports("corner-shape", "squircle"),
  );
  if (!supportsSquircles) return;

  for (const surface of [panel, card, media]) {
    const cornerShape = await surface.evaluate((element) =>
      getComputedStyle(element).getPropertyValue("corner-shape"),
    );
    expect(cornerShape).toMatch(/^(squircle|superellipse\(2\))$/);
  }
});

test("media keeps its grid clipping after switching through list view", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("button", { name: "List view", exact: true }).click();
  await expect(page.locator(".library-list-row").first()).toBeVisible();
  await page.getByRole("button", { name: "Grid view", exact: true }).click();

  const cards = page.locator(".library-card");
  await expect(cards.first()).toBeVisible();
  for (const delay of [0, 75, 150, 250, 400]) {
    if (delay) await page.waitForTimeout(delay);
    const mediaFrames = await cards.evaluateAll((nodes) =>
      nodes.flatMap((card) => {
        const media = card.querySelector<HTMLElement>(".library-card-media");
        if (!media) return [];
        const cardBox = card.getBoundingClientRect();
        const mediaBox = media.getBoundingClientRect();
        const picture = media.querySelector<HTMLElement>("img");
        const pictureBox = picture?.getBoundingClientRect();
        const style = getComputedStyle(media);
        return [{
          cardLeft: cardBox.left,
          cardRight: cardBox.right,
          mediaLeft: mediaBox.left,
          mediaRight: mediaBox.right,
          overflow: style.overflow,
          radius: style.borderRadius,
          pictureLeft: pictureBox?.left,
          pictureRight: pictureBox?.right,
        }];
      }),
    );
    expect(mediaFrames.length).toBeGreaterThan(1);
    for (const frame of mediaFrames) {
      expect(frame.overflow).toBe("hidden");
      expect(frame.radius).toBe("64px");
      expect(frame.mediaLeft).toBeGreaterThanOrEqual(frame.cardLeft - 1);
      expect(frame.mediaRight).toBeLessThanOrEqual(frame.cardRight + 1);
      if (frame.pictureLeft !== undefined && frame.pictureRight !== undefined) {
        expect(frame.pictureLeft - frame.cardLeft).toBeCloseTo(8, 0);
        expect(frame.cardRight - frame.pictureRight).toBeCloseTo(8, 0);
      }
    }
  }

  await page.screenshot({
    path: testInfo.outputPath("grid-after-list.png"),
    fullPage: true,
  });
});

test("a link without preview bytes shows its favicon", async ({ page }, testInfo) => {
  await page.unroute("https://www.google.com/s2/favicons**");
  await page.route("https://www.google.com/s2/favicons**", (route) =>
    route.fulfill({
      body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="oklch(0.590960289 0.230996727 282.863669006)"/><path d="M9 16h14M16 9v14" stroke="oklch(1 0 0)" stroke-width="3"/></svg>',
      contentType: "image/svg+xml",
      status: 200,
    }),
  );
  await page.reload();

  const card = page.locator(".library-card").filter({
    has: page.getByRole("heading", { name: "example.com/fallback" }),
  });
  const favicon = card.locator('.library-card-media img[src*="google.com/s2/favicons"]');
  await expect(favicon).toBeVisible();
  await expect(favicon).toHaveAttribute("src", /domain=example\.com/);
  await card.screenshot({ path: testInfo.outputPath("favicon-fallback.png") });
});

test("list link media and title open the saved website", async ({ page }) => {
  await page.getByRole("button", { name: "List view", exact: true }).click();
  const row = page.locator(".library-list-row").filter({
    hasText: "Footer reference",
  });
  const links = row.getByRole("link", {
    name: "Open Footer reference",
    exact: true,
  });

  await expect(links).toHaveCount(2);
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute("href", "https://example.com/footer");
    await expect(link).toHaveAttribute("target", "_blank");
  }
  await expect(
    row.getByRole("button", { name: "Open Footer reference", exact: true }),
  ).toHaveCount(0);
});

test("item types live in the toolbar while library destinations stay in the sidebar", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const sidebar = page.getByRole("complementary", { name: "Sidebar" });
  for (const label of ["All items", "Unsorted"]) {
    await expect(sidebar.getByRole("button", { name: label, exact: true })).toBeVisible();
  }
  for (const label of ["Images", "Links", "Notes"]) {
    await expect(sidebar.getByRole("button", { name: label, exact: true })).toHaveCount(0);
  }

  const typeMenu = page.getByRole("combobox", { name: /^Filter by type:/ });
  const layoutControls = page.getByRole("group", { name: "Library layout" });
  const sortMenu = page.getByRole("combobox", { name: /^Sort library:/ });
  const scopeBounds = (await typeMenu.boundingBox())!;
  const layoutBounds = (await layoutControls.boundingBox())!;
  const sortBounds = (await sortMenu.boundingBox())!;
  expect(scopeBounds.x + scopeBounds.width).toBeLessThanOrEqual(sortBounds.x);
  expect(sortBounds.x + sortBounds.width).toBeLessThanOrEqual(layoutBounds.x);

  await typeMenu.click();
  const menu = page.getByRole("listbox", { name: "Filter by type" });
  const expectedCounts = new Map([
    ["All types", "4"],
    ["Images", "1"],
    ["Links", "2"],
    ["Notes", "1"],
  ]);
  for (const [label, count] of expectedCounts) {
    await expect(menu.getByRole("option", { name: new RegExp(label) })).toContainText(count);
  }

  await menu.getByRole("option", { name: /Images/ }).click();
  await expect(page).toHaveURL(/type=image/);
  await expect(page.getByRole("heading", { name: "Images", exact: true })).toBeVisible();
  await expect(menu).toBeVisible();
  await page.getByRole("option", { name: /All types/ }).click();
  await expect(page).not.toHaveURL(/type=/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "All items", exact: true })).toBeVisible();
});

test("sidebar section icons align and All items does not reuse the Grid icon", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const sidebar = page.getByRole("complementary", { name: "Sidebar" });
  const allItemsIcon = sidebar
    .getByRole("button", { name: "All items", exact: true })
    .locator("svg");
  const collectionsIcon = sidebar
    .getByRole("button", { name: "Collections", exact: true })
    .locator("svg")
    .first();
  const gridIcon = page
    .getByRole("button", { name: "Grid view", exact: true })
    .locator("svg");

  const allItemsBounds = (await allItemsIcon.boundingBox())!;
  const collectionsBounds = (await collectionsIcon.boundingBox())!;
  expect(Math.abs(allItemsBounds.x - collectionsBounds.x)).toBeLessThanOrEqual(1);
  expect(await allItemsIcon.innerHTML()).not.toBe(await gridIcon.innerHTML());
  await expect(
    sidebar.getByRole("button", { name: "New collection" }),
  ).toHaveCount(0);
});

for (const view of ["Grid", "List"] as const) {
  test(`${view}: collection context opens that collection`, async ({ page }) => {
    await page.getByRole("button", { name: `${view} view`, exact: true }).click();
    const item = page.locator(view === "Grid" ? ".library-card" : ".library-list-row").filter({ hasText: "Customer support" });
    const collection = item.getByRole("button", {
      name: "UI inspiration",
      exact: true,
    });
    await collection.click();
    await expect(page).toHaveURL(/collection=c(?:&|$)/);
    await expect(page.getByRole("heading", { name: "UI inspiration", exact: true })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
}

test("active tag clears from the visible filter summary", async ({ page }, testInfo) => {
  const card = page.locator(".library-card").filter({ hasText: "Customer support" });
  await card.hover();
  await card.getByRole("button", { name: "UI inspiration", exact: true }).click();
  await card.getByRole("button", { name: "1 tag" }).click();
  await card.getByRole("button", { name: "minimal", exact: true }).click();

  const header = page.getByRole("banner");
  const heading = header.getByRole("heading", { name: "UI inspiration" });
  const summary = header.getByRole("group", { name: "Active filters" });
  const clear = summary.getByRole("button", { name: "Remove tag filter: minimal" });
  await expect(heading).toBeVisible();
  await expect(clear).toBeVisible();
  await expect(page.getByRole("main")).toHaveCSS("scrollbar-width", "thin");
  await expect(clear).toContainText("minimal");
  const summaryBox = (await summary.boundingBox())!;
  const clearBox = (await clear.boundingBox())!;
  expect(clearBox.x).toBeGreaterThanOrEqual(summaryBox.x);
  expect(clearBox.x + clearBox.width).toBeLessThanOrEqual(summaryBox.x + summaryBox.width);
  await expect(page.getByRole("main").getByText(/Tag:/)).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath("active-tag-summary.png") });

  await clear.click();
  await expect(page).toHaveURL(/collection=c(?:&|$)/);
  await expect(header.getByRole("heading", { name: "UI inspiration" })).toBeVisible();
});

for (const view of ["Grid", "List"] as const) {
  for (const title of ["Customer support", "Footer reference"]) {
    test(`${view}: ${title} exposes tags that open the tag view`, async ({ page }) => {
      await page.getByRole("button", { name: `${view} view`, exact: true }).click();
      const item = page.locator(view === "Grid" ? ".library-card" : ".library-list-row").filter({ hasText: title });
      if (view === "Grid") await item.hover();
      await item.getByRole("button", { name: "1 tag" }).click();
      await expect(item.getByRole("button", { name: "minimal", exact: true })).toBeVisible();
      await item.getByRole("button", { name: "minimal", exact: true }).click();
      await expect(page).toHaveURL(/tag=t(?:&|$)/);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(item).toBeVisible();
    });
  }

  test(`${view}: extra image tags expand and navigate without opening the image`, async ({ page }) => {
    await page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>(resolve => {
        const request = indexedDB.open("keepall");
        request.onsuccess = () => resolve(request.result);
      });
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(["items", "tags"], "readwrite");
        tx.objectStore("tags").put({ id: "t2", name: "motion", createdAt: 2 });
        tx.objectStore("tags").put({ id: "t3", name: "typography", createdAt: 3 });
        const request = tx.objectStore("items").get("image");
        request.onsuccess = () => tx.objectStore("items").put({ ...request.result, tagIds: ["t", "t2", "t3"] });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    });
    await page.reload();
    await page.getByRole("button", { name: `${view} view`, exact: true }).click();
    const item = page.locator(view === "Grid" ? ".library-card" : ".library-list-row").filter({ hasText: "Customer support" });
    if (view === "Grid") await item.hover();
    const overflow = item.getByRole("button", { name: "3 tags" });
    const tag = item.getByRole("button", { name: "typography", exact: true });
    await expect(tag).toHaveCount(0);
    await overflow.click();
    await tag.focus();
    await page.keyboard.press("Escape");
    await expect(overflow).toBeFocused();
    await overflow.click();
    await tag.click();
    await expect(page).toHaveURL(/tag=t3(?:&|$)/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator(view === "Grid" ? ".library-card" : ".library-list-row")).toHaveCount(1);
  });
}

test("tagged images stay discoverable in All items and Unsorted in a large library", async ({ page }) => {
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>(resolve => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("items", "readwrite");
      const image = tx.objectStore("items").get("image");
      image.onsuccess = () => tx.objectStore("items").put({ ...image.result, collectionIds: [], createdAt: 10000 });
      for (let i = 0; i < 70; i++) tx.objectStore("items").put({ id: `unsorted-${i}`, type: "note", title: `Unsorted ${i}`, content: "A design reference.", createdAt: 100 + i, updatedAt: 1, collectionIds: [], tagIds: [] });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  });
  await page.reload();
  for (const view of ["Grid", "List"]) {
    await page.getByRole("button", { name: `${view} view`, exact: true }).click();
    for (const scope of ["All items", "Unsorted", "All items"]) {
      await page.getByRole("button", { name: scope, exact: true }).click();
      const item = page.locator(view === "Grid" ? ".library-card" : ".library-list-row").filter({ hasText: "Customer support" });
      if (view === "Grid") await item.hover();
      const trigger = item.getByRole("button", { name: "1 tag" });
      await expect(trigger).toBeVisible();
      if (await trigger.getAttribute("aria-expanded") === "false") await trigger.click();
      await expect(item.getByRole("button", { name: "minimal", exact: true })).toBeVisible();
      await item.getByRole("button", { name: "minimal", exact: true }).click();
      await expect(page).toHaveURL(/tag=t(?:&|$)/);
      await expect(item.getByRole("button", { name: "1 tag", exact: true })).toBeVisible();
    }
  }
});

test("long Library content fades only the edges with hidden items", async ({ page }) => {
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>(resolve => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("items", "readwrite");
      for (let index = 0; index < 70; index++) {
        tx.objectStore("items").put({
          id: `fade-${index}`,
          type: "note",
          title: `Fade check ${index}`,
          content: "A design reference.",
          createdAt: 100 + index,
          updatedAt: 1,
          collectionIds: [],
          tagIds: [],
        });
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  });
  await page.reload();

  // ScrollPanel owns the scrolling viewport and its fade inside <main>.
  const library = page.getByRole("main").locator('[data-slot="scroll-area-viewport"]').first();
  await expect(library).toHaveClass(/scroll-fade/);
  expect(Number.parseFloat(await library.evaluate(element => getComputedStyle(element).getPropertyValue("--scroll-fade-edge-opacity")))).toBeCloseTo(0.35);

  const fadeVisible = async (edge: "t" | "b") =>
    library.evaluate(
      (element, property) => {
        const value = getComputedStyle(element).getPropertyValue(property).trim();
        return value !== "0px" && !value.includes("(0 *");
      },
      `--scroll-fade-${edge}`,
    );

  await expect.poll(() => fadeVisible("t")).toBe(false);
  await expect.poll(() => fadeVisible("b")).toBe(true);

  await library.evaluate((element) => {
    element.scrollTop = (element.scrollHeight - element.clientHeight) / 2;
  });
  await expect.poll(() => fadeVisible("t")).toBe(true);
  await expect.poll(() => fadeVisible("b")).toBe(true);

  await library.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await expect.poll(() => fadeVisible("t")).toBe(true);
  await expect.poll(() =>
    library.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
      const value = getComputedStyle(element)
        .getPropertyValue("--scroll-fade-b")
        .trim();
      return value !== "0px" && !value.includes("(0 *");
    }),
  ).toBe(false);
});

test("list links skip OG assets and fall back to offline-safe link glyphs", async ({ page }) => {
  await page.reload();
  await page.getByRole("button", { name: "List view", exact: true }).click();
  // List rows show favicons rather than OG assets; beforeEach aborts favicon requests, so the glyph stays.
  for (const id of ["link", "fallback"]) {
    const row = page.locator(`[data-item-id="${id}"] .library-list-row`);
    await expect(row).toBeVisible();
    await expect(row.locator('img[src^="blob:"]')).toHaveCount(0);
    await expect(row.locator('img[src^="http"]')).toHaveCount(0);
    await expect(row.locator(".library-list-thumbnail svg").first()).toBeVisible();
  }
});

test("mixed cards preserve image proportions, readable notes and compact fallbacks", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const image = page.locator(".library-card").filter({ has: page.getByRole("heading", { name: "Customer support" }) });
  const picture = image.locator("img");
  await expect(picture).toBeVisible();
  await expect.poll(() => picture.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBe(600);
  const bounds = await picture.boundingBox();
  expect(bounds!.width / bounds!.height).toBeCloseTo(2.5, 1);
  const note = page.locator(".library-card").filter({ has: page.getByRole("heading", { name: "Design notes" }) });
  await expect(note.locator("img")).toHaveCount(0);
  await expect(note.getByRole("link", { name: /Design notes/ })).toContainText("Let the image lead.");
  const link = page.locator(".library-card").filter({ has: page.getByRole("heading", { name: "Footer reference" }) });
  await expect(link.locator('img[src^="blob:"]')).toBeVisible();
  await expect(link.getByText("A spacious footer for a portfolio.")).toBeVisible();
  const fallback = page.locator(".library-card").filter({ has: page.getByRole("heading", { name: "example.com/fallback" }) });
  await expect(fallback.locator("img")).toHaveCount(0);
  await expect(fallback.locator(".library-card-media > div svg")).toBeVisible();
  await expect(fallback).toHaveCSS("border-radius", "64px");
  const fallbackMedia = (await fallback.locator(".library-card-media").boundingBox())!;
  expect(fallbackMedia.width / fallbackMedia.height).toBeCloseTo(1.6, 1);
  await page.getByRole("button", { name: "Theme", exact: true }).click();
  await expect(fallback).toHaveCSS("background-image", "none");
  await expect(fallback).toHaveCSS("background-color", "oklch(0.262807 0.00348218 228.927)");
});

test("desktop card actions reveal on hover or focus and stay visible while open", async ({ page }) => {
  const card = page.locator(".library-card").first();
  const actions = card.locator("button.library-card-actions");
  const trigger = actions;
  await page.mouse.move(0, 0);
  await expect(actions).toHaveCSS("opacity", "0");
  await card.hover();
  await expect(actions).toHaveCSS("opacity", "1");
  await trigger.click();
  await page.mouse.move(0, 0);
  await expect(actions).toHaveCSS("opacity", "1");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(actions).toHaveCSS("opacity", "1");
  await page.getByRole("button", { name: "All items", exact: true }).focus();
  await expect(actions).toHaveCSS("opacity", "0");
  await trigger.focus();
  await expect(actions).toHaveCSS("opacity", "1");
});

test("organizer opens from the side without resizing the card", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("tags", "readwrite");
      tx.objectStore("tags").put({ id: "t2", name: "research", createdAt: 2 });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    window.dispatchEvent(new Event("keepall:items-changed"));
  });
  const note = page.locator(".library-card").filter({ hasText: "Design notes" });
  const before = (await note.boundingBox())!;

  await note.hover();
  await note.locator("button.library-card-actions").click();
  await page.getByRole("menuitem", { name: "Organize" }).click();

  const drawer = page.getByRole("dialog", { name: "Organize Design notes" });
  await expect(drawer).toBeVisible();
  await expect(note.locator("button.library-card-actions")).toHaveAttribute("aria-expanded", "false");
  await expect.poll(async () => {
    const box = await drawer.boundingBox();
    return box ? Math.round(box.x + box.width) : null;
  }).toBe(1440);
  const drawerBox = (await drawer.boundingBox())!;
  expect(Math.abs(drawerBox.x + drawerBox.width - 1440)).toBeLessThanOrEqual(1);
  expect(drawerBox.width).toBeLessThanOrEqual(480);
  expect(drawerBox.height).toBe(900);
  expect(await note.boundingBox()).toEqual(before);
  await expect(drawer.getByLabel("Add tag")).toBeVisible();
  await expect(drawer.getByLabel("Move to collection")).toBeVisible();
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await drawer.getByLabel("Add tag").fill("res");
  await expect(drawer.getByRole("list", { name: "Existing tags" })).toContainText("research");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(drawer).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(note.locator("button.library-card-actions")).toBeFocused();

  await page.setViewportSize({ width: 390, height: 844 });
  const closeNavigation = page.getByRole("button", { name: "Close navigation", exact: true });
  if (await closeNavigation.isVisible()) await closeNavigation.click();
  await note.hover();
  await note.locator("button.library-card-actions").click();
  await page.getByRole("menuitem", { name: "Organize" }).click();
  await expect.poll(async () => {
    const box = await drawer.boundingBox();
    return box ? Math.round(box.x + box.width) : null;
  }).toBe(390);
  const narrowDrawerBox = (await drawer.boundingBox())!;
  expect(narrowDrawerBox.x).toBe(0);
  expect(narrowDrawerBox.height).toBe(844);
  await page.keyboard.press("Escape");
});

test("image edge overlay follows the media clip in both themes", async ({ page }) => {
  const card = page.locator(".library-card").first();
  const image = card.locator("img");
  await expect(image).toBeVisible();
  await expect(card).toHaveCSS("border-radius", "64px");
  await expect(card).toHaveCSS("padding", "8px 8px 2px");
  await expect(image).toHaveCSS("border-radius", "56px");
  const media = card.locator(".library-card-media");
  for (const [theme, color] of [["light", "oklch(0 0 0 / 0.08)"], ["dark", "oklch(1 0 0 / 0.08)"]]) {
    if (await page.locator("html").getAttribute("data-theme") !== theme) {
      await page.getByRole("button", { name: "Theme", exact: true }).click();
    }
    const edge = await media.evaluate(element => {
      const style = getComputedStyle(element, "::after");
      return { shadow: style.boxShadow, pointerEvents: style.pointerEvents };
    });
    expect(edge.shadow).toContain(color);
    expect(edge.pointerEvents).toBe("none");
  }
});

test("card actions, tag disclosure, selection and collection context work", { tag: "@smoke" }, async ({ page }) => {
  const note = page.locator(".library-card").filter({ hasText: "Design notes" });
  const tagControl = note.locator(".library-card-tag-control");
  await page.mouse.move(0, 0);
  await expect(tagControl).toHaveCSS("opacity", "1");
  const heightBeforeTags = (await note.boundingBox())!.height;
  await note.getByRole("button", { name: "1 tag" }).click();
  await expect(note.getByRole("button", { name: "minimal", exact: true })).toBeVisible();
  await expect(note.locator("..")).toHaveCSS("z-index", "40");
  const removeTag = note.getByRole("button", { name: "Remove tag minimal" });
  await expect(removeTag).toBeVisible();
  await expect(removeTag.locator("svg")).toHaveCount(1);
  await removeTag.click();
  await expect(note.getByRole("button", { name: "1 tag" })).toHaveCount(0);
  expect((await note.boundingBox())!.height).toBe(heightBeforeTags);
  await note.hover();
  await note.locator("button.library-card-actions").click();
  await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  await page.getByRole("dialog", { name: "Edit note" }).getByRole("button", { name: "Cancel edit" }).click();
  await expect(note.locator("button.library-card-actions")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(note.locator("button.library-card-actions")).toBeFocused();
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  await page.getByRole("dialog", { name: "Edit note" }).getByLabel("Note content").fill("Updated note body");
  await page.getByRole("dialog", { name: "Edit note" }).getByRole("button", { name: "Save note" }).click();
  await expect(note).toContainText("Updated note body");
  await note.hover();
  await note.locator("label").filter({ has: page.getByRole("checkbox") }).click();
  await expect(note.getByRole("checkbox")).toBeChecked();
  await note.locator("label").filter({ has: page.getByRole("checkbox") }).click();
  await jumpTo(page, "UI inspiration");
  await expect(note.getByRole("list", { name: "Collections" })).toHaveCount(0);
  await note.hover();
  await note.locator("button.library-card-actions").click();
  await page.getByRole("menuitem", { name: "Pin", exact: true }).click();
  await expect(note.getByRole("img", { name: "Pinned in this collection" })).toBeVisible();
  await expect(async () => {
    await note.hover();
    await note.locator("button.library-card-actions").click({ timeout: 1000 });
  }).toPass();
  await expect(page.getByRole("menuitem", { name: "Unpin", exact: true })).toBeVisible();
});

test("opening one card menu closes the menu left open on another card", { tag: "@smoke" }, async ({ page }) => {
  const first = page.locator(".library-card").filter({ hasText: "Customer support" });
  const second = page.locator(".library-card").filter({ hasText: "Design notes" });

  await first.hover();
  await first.locator("button.library-card-actions").click();
  await expect(page.getByRole("menuitem", { name: "Edit", exact: true })).toBeVisible();

  await second.hover();
  await second.locator("button.library-card-actions").click();
  await expect(page.getByRole("menu", { name: "Actions for Design notes" }).getByRole("menuitem", { name: "Edit", exact: true })).toBeVisible();
  await expect(page.getByRole("menu", { name: "Actions for Customer support" })).toHaveCount(0);
  await expect(first.locator("button.library-card-actions")).toHaveAttribute("aria-expanded", "false");
  await expect(second.locator("button.library-card-actions")).toHaveAttribute("aria-expanded", "true");

  await first.locator(".library-card-tag-control > button").click();
  await expect(page.getByRole("menuitem", { name: "Edit", exact: true })).toBeHidden();
});

test("selecting a card keeps the library header in place and draws the state inside the card", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const heading = page.getByRole("heading", { name: "All items", exact: true });
  const header = page.locator("header").filter({ has: page.locator("#library-heading") });
  const layoutControls = page.getByRole("group", { name: "Library layout" });
  const card = page.locator(".library-card").filter({ hasText: "Customer support" });
  const headerBefore = (await header.boundingBox())!;
  const cardBefore = (await card.boundingBox())!;
  const fillBefore = await card.evaluate(element => getComputedStyle(element).backgroundColor);

  await card.hover();
  await card.locator("label").filter({ has: page.getByRole("checkbox") }).click();

  const bulkActions = page.getByRole("region", { name: "Bulk actions" });
  await expect(bulkActions).toBeVisible();
  const chooseAction = async (name: string) => {
    const inline = bulkActions.getByRole("button", { name, exact: true });
    if (await inline.isVisible()) await inline.click();
    else {
      await bulkActions.getByRole("button", { name: "Selection actions: 1 selected" }).click();
      await page.getByRole("menuitem", { name, exact: true }).click();
    }
  };
  const headerAfter = (await header.boundingBox())!;
  const cardAfter = (await card.boundingBox())!;
  expect(Math.abs(headerAfter.height - headerBefore.height)).toBeLessThanOrEqual(1);
  expect(Math.abs(cardAfter.y - cardBefore.y)).toBeLessThanOrEqual(1);

  await expect(heading).toBeVisible();
  await expect(layoutControls).toBeVisible();

  await expect(bulkActions).toHaveCSS("overflow-x", "visible");
  await chooseAction("Organize");
  const tagDialog = page.getByRole("dialog", {
    name: "Organize 1 selected item",
  });
  await expect(tagDialog).toBeVisible();
  const dialogBox = (await tagDialog.boundingBox())!;
  expect(dialogBox.x + dialogBox.width).toBe(1440);
  expect(dialogBox.height).toBe(1000);
  await expect(tagDialog.getByRole("button", { name: "Done", exact: true })).toBeInViewport();
  await page.screenshot({ path: testInfo.outputPath("bulk-tags-dialog.png") });
  await tagDialog.getByRole("button", { name: "Remove all tags" }).click();
  await expect(tagDialog.getByRole("list", { name: "Selected tags" })).toHaveCount(0);
  expect(Math.abs((await header.boundingBox())!.height - headerAfter.height)).toBeLessThanOrEqual(1);
  expect(Math.abs((await card.boundingBox())!.y - cardAfter.y)).toBeLessThanOrEqual(1);
  await page.keyboard.press("Escape");
  await expect(tagDialog).toBeHidden();

  await chooseAction("Organize");
  const collectionDialog = page.getByRole("dialog", {
    name: "Organize 1 selected item",
  });
  await collectionDialog.getByLabel("Move selection to collection").fill("UI");
  const collectionChoice = collectionDialog.getByRole("button", { name: "UI inspiration", exact: true });
  await expect(collectionChoice).toBeInViewport();
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath("bulk-collection-suggestions.png") });
  await page.keyboard.press("Escape");
  await expect(collectionDialog).toBeHidden();

  await chooseAction("Move to Trash");
  const deleteDialog = page.getByRole("dialog", {
    name: "Move 1 selected item to Trash",
  });
  await expect(deleteDialog).toBeVisible();
  expect(Math.abs((await header.boundingBox())!.height - headerAfter.height)).toBeLessThanOrEqual(1);
  expect(Math.abs((await card.boundingBox())!.y - cardAfter.y)).toBeLessThanOrEqual(1);
  await page.keyboard.press("Escape");
  await expect(deleteDialog).toBeHidden();

  await expect(card).toHaveCSS("outline-style", "none");
  const lightSelection = await card.evaluate(element => getComputedStyle(element).backgroundColor);
  expect(lightSelection).not.toBe(fillBefore);
  await expect(card.getByRole("checkbox")).toBeChecked();
  await card.screenshot({ path: testInfo.outputPath("selected-light.png") });

  await page.getByRole("button", { name: "Theme", exact: true }).click();
  await expect.poll(() => card.evaluate(element => getComputedStyle(element).backgroundColor))
    .not.toBe(lightSelection);
  await card.screenshot({ path: testInfo.outputPath("selected-dark.png") });

  await page.setViewportSize({ width: 320, height: 900 });
  const closeNavigation = page.getByRole("button", { name: "Close navigation", exact: true });
  await expect(closeNavigation).toBeVisible();
  await closeNavigation.click();
  await expect(bulkActions).toBeVisible();
  await expect(bulkActions.getByRole("button", { name: "Selection actions: 1 selected" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: /^Filter by type:/ })).toBeVisible();
  await expect(layoutControls).toBeVisible();
  await expect(page.getByRole("combobox", { name: /^Sort library:/ })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("selection actions stay on one row and list selection has a rounded inset surface", async ({ page }) => {
  await page.setViewportSize({ width: 1040, height: 800 });
  await page.getByRole("button", { name: "List view", exact: true }).click();
  const row = page.locator(".library-list-row").filter({ hasText: "Customer support" });
  await row.hover();
  await row.locator("label").filter({ has: page.getByRole("checkbox") }).click();

  const bulkActions = page.getByRole("region", { name: "Bulk actions" });
  const actionCenters = await bulkActions.getByRole("button").evaluateAll(buttons =>
    buttons.map(button => button.getBoundingClientRect().y + button.getBoundingClientRect().height / 2),
  );
  expect(Math.max(...actionCenters) - Math.min(...actionCenters)).toBeLessThanOrEqual(1);

  const surface = await row.evaluate(element => {
    const style = getComputedStyle(element);
    return { borderRadius: style.borderRadius, paddingInlineStart: style.paddingInlineStart };
  });
  expect(Number.parseFloat(surface.borderRadius)).toBeGreaterThan(0);
  expect(Number.parseFloat(surface.paddingInlineStart)).toBeGreaterThan(0);
});

test("masonry places the next card below a shorter card, not a full row", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>(resolve => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("items", "readwrite");
      for (let i = 0; i < 2; i++) tx.objectStore("items").put({ id: `packing-${i}`, type: "note", title: `Packing note ${i}`, content: "A short observation.", createdAt: -i, updatedAt: 1, collectionIds: [], tagIds: [] });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  });
  await page.reload();
  const cards = page.locator(".library-card");
  await expect(cards).toHaveCount(6);
  await expectCardsNotToOverlap(page);
  await expect(async () => {
    const boxes = await cards.evaluateAll(nodes => nodes.map(node => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return { x, y, width, height };
    }));
    const tallestBottom = Math.max(...boxes.slice(0, 3).map(box => box.y + box.height));
    expect(boxes.slice(3).some(box => box.y < tallestBottom + 19)).toBe(true);
  }).toPass({ timeout: 5000 });
});

test("masonry stays stable while a note modal is open and resizing", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("button", { name: "Collapse", exact: true }).click();
  const note = page.locator(".library-card").filter({ hasText: "Design notes" });
  await note.hover();
  await note.locator("button.library-card-actions").click();
  await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  const editor = page.getByRole("dialog", { name: "Edit note" });
  await editor.getByLabel("Note content").fill("Keep this unsaved draft while resizing.");
  await expectCardsNotToOverlap(page);
  for (const width of [1024, 640, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await expect(editor.getByLabel("Note content")).toHaveValue("Keep this unsaved draft while resizing.");
    await expectCardsNotToOverlap(page);
    await expect.poll(() => page.locator("main").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
  await editor.getByRole("button", { name: "Cancel edit" }).click();
  await expectCardsNotToOverlap(page);
});

test("masonry preserves ordering through search, sorting and view switching", async ({ page }) => {
  const headings = page.locator(".library-card").getByRole("heading");
  await expect(headings).toHaveText(["Customer support", "Design notes", "Footer reference", "example.com/fallback"]);
  await page.getByRole("combobox", { name: /^Sort library:/ }).click();
  await page.getByRole("option", { name: "Oldest first", exact: true }).click();
  await expect(headings).toHaveText(["example.com/fallback", "Footer reference", "Design notes", "Customer support"]);
  await expectCardsNotToOverlap(page);
  await page.getByLabel("Search", { exact: true }).fill("Design notes");
  await expect(headings).toHaveText(["Design notes"]);
  await page.getByLabel("Search", { exact: true }).fill("");
  await expect(headings).toHaveCount(4);
  await page.getByRole("button", { name: "List view" }).click();
  await expect(page.locator(".library-card")).toHaveCount(0);
  await page.getByRole("button", { name: "Grid view" }).click();
  await expect(headings).toHaveCount(4);
  await expectCardsNotToOverlap(page);
});

test("list rows use open surfaces with thumbnails, excerpts and collection context", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("button", { name: "List view" }).click();
  const rows = page.locator(".library-list-row");
  await expect(rows).toHaveCount(4);
  const image = rows.filter({ hasText: "Customer support" });
  const note = rows.filter({ hasText: "Design notes" });
  const link = rows.filter({ hasText: "Footer reference" });
  await expect(image).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(image).toHaveCSS("border-top-width", "0px");
  await expect(image).toHaveCSS("border-bottom-width", "0px");
  await expect(image.locator('img[src^="blob:"]')).toBeVisible();
  await expect(link.locator('img[src^="blob:"]')).toHaveCount(0);
  await expect(note.locator(".library-list-secondary")).toContainText("Let the image lead.");
  await expect(link).toContainText("example.com");
  await expect(link).not.toContainText("A spacious footer for a portfolio.");
  await expect(note.getByLabel("Collections", { exact: true })).toContainText("UI inspiration");
  await expect(note.getByRole("button", { name: "1 tag", exact: true })).toBeVisible();
  await jumpTo(page, "UI inspiration");
  await expect(note.getByLabel("Collections", { exact: true })).toHaveCount(0);
});

test("list menus support editing, cancel-delete, selection and collection pinning", { tag: "@smoke" }, async ({ page }) => {
  await page.getByRole("button", { name: "List view" }).click();
  const note = page.locator(".library-list-row").filter({ hasText: "Design notes" });
  await page.mouse.move(0, 0);
  await expect(note.locator("button.library-card-actions")).toHaveCSS("opacity", "0");
  await note.locator("button.library-card-actions").focus();
  await expect(note.locator("button.library-card-actions")).toHaveCSS("opacity", "1");
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  const editor = page.getByRole("dialog", { name: "Edit note" });
  await expect(editor.getByLabel("Note content")).toBeFocused();
  await editor.getByLabel("Note content").fill("Updated from the open list.");
  await editor.getByRole("button", { name: "Save note" }).click();
  await expect(note).toContainText("Updated from the open list.");
  await note.hover();
  await note.locator("button.library-card-actions").click();
  await page.getByRole("menuitem", { name: "Move to Trash", exact: true }).click();
  await expect(note).toHaveCount(0);
  await page.getByRole("button", { name: "Undo moving Design notes to Trash" }).click();
  await expect(note).toBeVisible();
  await note.hover();
  await note.locator("label").filter({ has: page.getByRole("checkbox") }).click();
  await expect(note.getByRole("checkbox")).toBeChecked();
  await note.locator("label").filter({ has: page.getByRole("checkbox") }).click();
  await jumpTo(page, "UI inspiration");
  await note.hover();
  await note.locator("button.library-card-actions").click();
  await page.getByRole("menuitem", { name: "Pin", exact: true }).click();
  await expect(note.getByText("Pinned in this collection", { exact: true })).toBeAttached();
  await note.hover();
  await note.locator("button.library-card-actions").click();
  await expect(page.getByRole("menuitem", { name: "Unpin", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await note.locator(".library-list-body").getByRole("link", { name: "Open Design notes", exact: true }).click();
  await expect(page).toHaveURL(/\/items\/note(?:\?|$)/);
  await page.getByRole("link", { name: "Back to library", exact: true }).click();
  await expect(note).toBeVisible();
});

for (const width of [320, 768, 1024, 1440]) {
  test(`open list fits at ${width}px in both themes`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const close = page.getByRole("button", { name: "Close navigation", exact: true });
    if (width < 768) {
      await expect(close).toBeVisible();
      await close.click();
    }
    await page.getByRole("button", { name: "List view" }).click();
    const row = page.locator(".library-list-row").first();
    for (const theme of ["light", "dark"]) {
      const themeButton = page.getByRole("button", { name: "Theme", exact: true });
      if ((await themeButton.getAttribute("aria-pressed")) !== String(theme === "dark")) await themeButton.click();
      await expect(row).toBeVisible();
      expect(await page.locator("main").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      await row.hover();
      await row.locator("button.library-card-actions").click();
      await expect(page.getByRole("menuitem", { name: "Edit", exact: true })).toBeInViewport();
      await row.locator("button.library-card-actions").press("Escape");
    }
  });
}

test("image page shares the rounder card and panel curves", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1707, height: 825 });
  const libraryImage = page.locator(".library-card-media img").first();
  for (const theme of ["light", "dark"]) {
    const toggle = page.getByRole("button", { name: "Theme", exact: true });
    if ((await toggle.getAttribute("aria-pressed")) !== String(theme === "dark")) await toggle.click();
    await expect(libraryImage).toHaveCSS(
      "outline-color",
      theme === "light" ? "oklch(0 0 0 / 0.08)" : "oklch(1 0 0 / 0.08)",
    );
  }
  await expect(libraryImage).toHaveCSS("border-radius", "56px");
  if (await page.evaluate(() => CSS.supports("corner-shape", "squircle"))) {
    await expect(libraryImage).toHaveCSS("corner-shape", /^(squircle|superellipse\(2\))$/);
  }
  await page.getByRole("link", { name: "Open Customer support", exact: true }).click();
  const gallery = page.locator(".item-workspace-media");
  const imageButton = page.getByRole("button", { name: "View image full screen" });
  const details = page.getByRole("complementary", { name: "Image details" });
  await expect(gallery.locator("img")).toBeVisible();
  await gallery.locator("img").evaluate(img => (img as HTMLImageElement).decode());
  await expect(gallery.locator("img")).toHaveCSS("outline-style", "solid");
  await expect(gallery.locator("img")).toHaveCSS("outline-width", "1px");
  await expect(gallery.locator("img")).toHaveCSS("outline-offset", "-1px");
  await expect(gallery.locator("img")).toHaveCSS("border-radius", "0px");
  await expect(gallery).toHaveCSS("box-shadow", "none");
  const insetBorder = await gallery.evaluate(element => {
    const style = getComputedStyle(element, "::after");
    return { content: style.content, zIndex: style.zIndex, boxShadow: style.boxShadow, pointerEvents: style.pointerEvents };
  });
  expect(insetBorder.content).toBe('""');
  expect(insetBorder.zIndex).toBe("20");
  expect(insetBorder.boxShadow).toMatch(/0px 0px 0px 1px inset$/);
  expect(insetBorder.pointerEvents).toBe("none");
  await page.screenshot({ path: testInfo.outputPath("image-page-desktop.png") });
  await expect(gallery).toHaveCSS("border-radius", "64px");
  await expect(gallery).toHaveCSS("border-width", "8px");
  await expect(imageButton).toHaveCSS("border-radius", "0px");
  await expect(details).toHaveCSS("border-radius", "32px");
  const itemControls = [
    page.getByRole("link", { name: "Back to library" }),
    page.getByRole("button", { name: "Edit details" }),
    page.getByRole("button", { name: "Organize" }),
    page.getByRole("button", { name: "Move item to Trash" }),
  ];
  for (const control of itemControls) {
    await expect(control).toHaveCSS("border-radius", "999px");
    if (await page.evaluate(() => CSS.supports("corner-shape", "squircle"))) {
      await expect(control).toHaveCSS("corner-shape", "superellipse(1.5)");
    }
  }
  for (const width of [1707, 390]) {
    await page.setViewportSize({ width, height: 825 });
    const outer = (await gallery.boundingBox())!;
    const inner = (await imageButton.boundingBox())!;
    expect(inner.x - outer.x).toBeCloseTo(8, 0);
    expect(inner.y - outer.y).toBeCloseTo(8, 0);
    expect(outer.width - inner.width).toBeCloseTo(16, 0);
    expect(outer.height - inner.height).toBeCloseTo(16, 0);
    await page.screenshot({ path: testInfo.outputPath(`image-page-${width}.png`) });
  }
  if (await page.evaluate(() => CSS.supports("corner-shape", "squircle"))) {
    for (const surface of [gallery, details]) {
      await expect(surface).toHaveCSS("corner-shape", /^(squircle|superellipse\(2\))$/);
    }
  }
});

test("image counter and arrow keys stay in sync in both views", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1707, height: 825 });
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
    });
    const canvas = document.createElement("canvas");
    canvas.width = 600;
    canvas.height = 400;
    const context = canvas.getContext("2d")!;
    for (const [x, y, color] of [
      [0, 0, "oklch(0.698143973 0.107042033 31.532390105)"], [300, 0, "oklch(0.731683642 0.069949897 173.038778453)"],
      [0, 200, "oklch(0.719162079 0.057884495 257.738024631)"], [300, 200, "oklch(0.817921445 0.102354539 81.559706876)"],
    ] as const) {
      context.fillStyle = color;
      context.fillRect(x, y, 300, 200);
    }
    const blob = await new Promise<Blob>(resolve => canvas.toBlob(result => resolve(result!)));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(["items", "assets"], "readwrite");
      tx.objectStore("assets").put({ id: "asset", bytes, mimeType: "image/png", byteLength: bytes.length, contentHash: "zoom-fixture", createdAt: 1 });
      const store = tx.objectStore("items");
      const request = store.get("image");
      request.onsuccess = () => store.put({ ...request.result, assetIds: Array.from({ length: 11 }, () => "asset") });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  });
  await page.goto("/items/image");
  const gallery = page.getByRole("region", { name: "Image gallery" });
  await expect(gallery.getByLabel("Current image", { exact: true })).toHaveAttribute("title", "Image 1 of 11");
  await page.keyboard.press("ArrowRight");
  await expect(gallery.getByLabel("Current image", { exact: true })).toHaveAttribute("title", "Image 2 of 11");
  await page.screenshot({ path: testInfo.outputPath("image-counter-page.png") });

  await page.getByRole("button", { name: "View image full screen" }).click();
  const viewer = page.getByRole("dialog", { name: "Focused image viewer" });
  await expect(viewer.getByLabel("Image 2 of 11", { exact: true })).toBeVisible();
  const next = viewer.getByRole("button", { name: "Next full-screen image" });
  const previous = viewer.getByRole("button", { name: "Previous full-screen image" });
  const nextBox = (await next.boundingBox())!;
  expect(nextBox.width).toBeGreaterThanOrEqual(56);
  expect(nextBox.height).toBeGreaterThanOrEqual(56);
  await next.click();
  await expect(viewer.getByLabel("Image 3 of 11", { exact: true })).toBeVisible();
  await next.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(viewer.getByLabel("Image 2 of 11", { exact: true })).toBeVisible();
  await previous.click();
  await expect(viewer.getByLabel("Image 1 of 11", { exact: true })).toBeVisible();

  const zoomIn = viewer.getByRole("button", { name: "Zoom in image" });
  await expect(zoomIn).toHaveCSS("cursor", "zoom-in");
  const zoomBox = (await zoomIn.boundingBox())!;
  await zoomIn.click({ position: { x: zoomBox.width * 0.25, y: zoomBox.height * 0.3 } });
  const zoomOut = viewer.getByRole("button", { name: "Zoom out image" });
  await expect(zoomOut).toHaveCSS("cursor", "grab");
  await expect(zoomOut).toHaveCSS("border-radius", "0px");
  expect((await zoomOut.boundingBox())!.width).toBeCloseTo(zoomBox.width * 2, 0);
  await expect(zoomOut.locator("img")).toHaveCSS("border-radius", "0px");
  await page.screenshot({ path: testInfo.outputPath("image-counter-zoomed.png") });
  await zoomOut.click();
  await expect(zoomIn).toBeVisible();
  await zoomIn.click();
  await viewer.getByRole("button", { name: "Zoom out", exact: true }).click();
  await expect(zoomIn).toBeVisible();
  await zoomIn.click();
  await next.click();
  await expect(zoomIn).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("image-counter-viewer.png") });
});

test("image page returns to a card with the same clipped media frame", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const card = page.locator(".library-card").filter({ has: page.getByRole("heading", { name: "Customer support" }) });
  await expect(card.locator("img")).toBeVisible();
  await card.locator("img").evaluate(img => (img as HTMLImageElement).decode());
  const before = (await card.boundingBox())!;
  const clipBefore = await card.locator(".library-card-media").evaluate(element => {
    const style = getComputedStyle(element);
    return {
      borderRadius: style.borderRadius,
      cornerShape: style.getPropertyValue("corner-shape"),
      overflow: style.overflow,
    };
  });
  await card.getByRole("link", { name: "Open Customer support", exact: true }).click();
  await expect(page).toHaveURL(/\/items\/image\?from=/);
  await expect(page.getByRole("region", { name: "Image gallery" })).toBeVisible();
  await page.getByRole("button", { name: "View image full screen" }).click();
  const viewer = page.getByRole("dialog", { name: "Focused image viewer" });
  await expect(viewer).toBeVisible();
  await expect(page.getByTestId("focused-image-scroll")).toHaveCSS(
    "overflow-y",
    "scroll",
  );
  const viewerImage = viewer.locator("img");
  await expect(viewerImage).toHaveCSS("outline-width", "1px");
  await expect(viewerImage).toHaveCSS("outline-offset", "-1px");
  await expect(viewerImage).toHaveCSS("border-radius", "0px");
  expect(
    await viewerImage.evaluate((image) => getComputedStyle(image).maxHeight),
  ).toBe("920px");
  await page.screenshot({ path: testInfo.outputPath("focused-image-viewer.png") });
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await page.getByRole("link", { name: "Back to library" }).click();
  await expect(page).toHaveURL("/");
  await expect(card.locator("img")).toBeVisible();
  await expect(async () => {
    const after = (await card.boundingBox())!;
    expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(1);
    expect(Math.abs(after.height - before.height)).toBeLessThanOrEqual(1);
  }).toPass({ timeout: 5000 });
  const clipAfter = await card.locator(".library-card-media").evaluate(element => {
    const style = getComputedStyle(element);
    return {
      borderRadius: style.borderRadius,
      cornerShape: style.getPropertyValue("corner-shape"),
      overflow: style.overflow,
    };
  });
  expect(clipAfter).toEqual(clipBefore);
  expect(clipAfter.overflow).toBe("hidden");
  await expectCardsNotToOverlap(page);
});

test("image page fits a narrow viewport with visual gallery controls", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Close navigation", exact: true }).click();
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction("items", "readwrite");
      const store = transaction.objectStore("items");
      const request = store.get("image");
      request.onsuccess = () => {
        store.put({
          ...request.result,
          assetIds: Array.from({ length: 8 }, () => "asset"),
        });
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
  });
  await page.reload();
  await expect(page.getByRole("button", { name: "Expand", exact: true })).toBeVisible();
  const card = page.locator(".library-card").filter({ has: page.getByRole("heading", { name: "Customer support" }) });
  await card.getByRole("link", { name: "Open Customer support", exact: true }).click();

  await expect(page.getByRole("region", { name: "Image gallery" })).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Image details" })).toBeAttached();
  await expect(page.getByRole("button", { name: /Show image/ })).toHaveCount(8);
  const media = page.locator(".item-workspace-media");
  const previous = page.getByRole("button", { name: "Previous image", exact: true });
  const next = page.getByRole("button", { name: "Next image", exact: true });
  const firstPreview = page.getByRole("button", { name: "Show image 1" });
  const mediaBox = (await media.boundingBox())!;
  for (const control of [previous, next]) {
    const box = (await control.boundingBox())!;
    expect(Math.abs(box.y + box.height / 2 - mediaBox.y - mediaBox.height / 2)).toBeLessThanOrEqual(1);
  }
  const previewBox = (await firstPreview.boundingBox())!;
  expect(previewBox.x - mediaBox.x).toBeLessThanOrEqual(8);
  expect(await page.locator("body").evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("image-item-page-mobile.png"), fullPage: true });
});

test("long image notes scroll inside the item page", async ({ page }) => {
  await page.setViewportSize({ width: 1707, height: 825 });
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction("items", "readwrite");
      const store = transaction.objectStore("items");
      const request = store.get("image");
      request.onsuccess = () => {
        store.put({
          ...request.result,
          caption: Array.from(
            { length: 80 },
            (_, index) => `Design observation ${index + 1}.`,
          ).join("\n\n"),
        });
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
  });
  await page.reload();
  const card = page.locator(".library-card").filter({
    has: page.getByRole("heading", { name: "Customer support" }),
  });
  await card.getByRole("link", { name: "Open Customer support", exact: true }).click();

  const scroller = page.getByTestId("item-page-scroll");
  await expect(scroller).toBeVisible();
  await expect(scroller).toHaveCSS("scrollbar-width", "none");
  const scrollerBox = (await scroller.boundingBox())!;
  expect(scrollerBox.x + scrollerBox.width).toBeCloseTo(1707, 0);
  expect(
    await scroller.evaluate((element) => element.scrollHeight > element.clientHeight),
  ).toBe(true);
  await scroller.evaluate((element) => element.scrollTo(0, element.scrollHeight));
  await expect(page.getByText("Design observation 80.")).toBeInViewport();
});

test("image page edits details, removes a tag, and deletes the item", async ({ page }, testInfo) => {
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction("items", "readwrite");
      const store = transaction.objectStore("items");
      const request = store.get("image");
      request.onsuccess = () => {
        store.put({ ...request.result, assetIds: ["asset", "asset"] });
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
  });
  await page.reload();
  const card = page.locator(".library-card").filter({
    has: page.getByRole("heading", { name: "Customer support" }),
  });
  await card.getByRole("link", { name: "Open Customer support", exact: true }).click();

  await page.getByRole("button", { name: "Edit details" }).click();
  const editDialog = page.getByRole("dialog", { name: "Edit image details" });
  const editActions = [
    editDialog.getByRole("button", { name: "Close" }),
    editDialog.getByRole("button", { name: "Cancel" }),
    editDialog.getByRole("button", { name: "Save changes" }),
  ];
  for (const control of editActions) {
    await expect(control).toHaveCSS("border-radius", "999px");
  }
  await editDialog.getByLabel("Title (optional)").fill("Checkout flow");
  await editDialog.getByRole("textbox", { name: "Notes", exact: true }).fill("Compare the empty and populated states.");
  await editDialog.getByLabel("Source URL (optional)").fill("https://example.com/checkout");
  await editDialog.getByRole("button", { name: "Save changes" }).click();
  await expect(editDialog).toBeHidden();
  await expect(page.getByRole("heading", { name: "Checkout flow" })).toBeVisible();
  await expect(page.getByRole("article", { name: "Notes" })).toContainText(
    "Compare the empty and populated states.",
  );

  await page.getByRole("button", { name: "Organize" }).click();
  const organizer = page.getByRole("dialog", { name: "Organize Checkout flow" });
  await expect(organizer).toBeInViewport();
  const organizerTag = organizer.getByRole("list", { name: "Selected tags" }).getByRole("listitem");
  for (const control of [
    organizerTag,
    organizer.getByRole("button", { name: "Remove tag minimal" }),
    organizer.getByRole("button", { name: "Done" }),
  ]) {
    await expect(control).toHaveCSS("border-radius", "999px");
    if (await page.evaluate(() => CSS.supports("corner-shape", "squircle"))) {
      await expect(control).toHaveCSS("corner-shape", "superellipse(1.5)");
    }
  }
  await page.screenshot({ path: testInfo.outputPath("image-item-page-organizer.png") });
  await organizer.getByRole("button", { name: "Remove tag minimal" }).click();
  await expect(organizer.getByRole("button", { name: "Remove tag minimal" })).toHaveCount(0);
  await organizer.getByRole("button", { name: "Done" }).click();
  await expect(organizer).toBeHidden();

  await page.getByRole("button", { name: "Current image actions" }).click();
  await page.getByRole("menuitem", { name: "Remove current image" }).click();
  const removeImageDialog = page.getByRole("dialog", {
    name: "Remove this image?",
  });
  await expect(removeImageDialog).toBeInViewport();
  const removeImage = removeImageDialog.getByRole("button", { name: "Remove image" });
  await expect(removeImage).toHaveCSS("border-radius", "999px");
  await removeImage.click();
  await expect(removeImageDialog).toBeHidden();
  await page.getByRole("button", { name: "Current image actions" }).click();
  // Escape must close this menu, not the full item view dialog behind it (7c6e9ef), so wait for the menu first.
  const imageMenu = page.getByRole("menu", { name: "Current image actions" });
  await expect(imageMenu.getByRole("menuitem", { name: "Replace current image" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Remove current image" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(imageMenu).toBeHidden();
  await page.screenshot({
    path: testInfo.outputPath("image-item-page-actions.png"),
  });

  await page.getByRole("button", { name: "Move item to Trash" }).click();
  const confirmation = page.getByRole("dialog", { name: "Move this item to Trash?" });
  await expect(confirmation).toBeInViewport();
  const confirmDelete = confirmation.getByRole("button", { name: "Move to Trash" });
  await expect(confirmDelete).toHaveCSS("border-radius", "999px");
  await confirmDelete.click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: "Checkout flow" })).toHaveCount(0);
});

test("a large library keeps measured card virtualization and reaches the last card", async ({ page }) => {
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>(resolve => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("items", "readwrite");
      for (let i = 0; i < 120; i++) tx.objectStore("items").put({ id: `extra-${i}`, type: "note", title: `Reference ${i}`, content: "Design observation. ".repeat(1 + i % 15), createdAt: 1000 + i, updatedAt: 1, collectionIds: [], tagIds: [] });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Reference 119", exact: true })).toBeVisible();
  expect(await page.locator(".library-card").count()).toBeLessThan(124);
  // ScrollPanel's viewport inside <main> is the library scroller (8152650).
  const main = page.locator("main").locator('[data-slot="scroll-area-viewport"]').first();
  // Scrolling changes the total estimate as variable-height rows are measured.
  await expect(async () => {
    await main.evaluate(el => el.scrollTo(0, el.scrollHeight));
    await expect(page.getByRole("heading", { name: "example.com/fallback", exact: true })).toBeInViewport();
  }).toPass();
  expect(await page.locator(".library-card").count()).toBeLessThan(124);
  expect(await main.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await expectCardsNotToOverlap(page);
  await jumpTo(page, "UI inspiration");
  await expect(page.locator(".library-card")).toHaveCount(4);
  await expect.poll(() => main.evaluate(el => el.scrollTop)).toBe(0);
  await expectCardsNotToOverlap(page);
  await page.getByRole("button", { name: "All items", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Reference 119", exact: true })).toBeVisible();
  expect(await page.locator(".library-card").count()).toBeLessThan(124);
  await page.getByRole("button", { name: "List view" }).click();
  await expect(page.locator(".library-list-row").first()).toBeVisible();
  expect(await page.locator(".library-list-row").count()).toBeLessThan(124);
  await expect(async () => {
    await main.evaluate(el => el.scrollTo(0, el.scrollHeight));
    await expect(page.locator('[data-item-id="fallback"] .library-list-row')).toBeInViewport();
  }).toPass({ timeout: 10000 });
  expect(await page.locator(".library-list-row").count()).toBeLessThan(124);
});

for (const width of [320, 768, 1024]) {
  test(`cards fit a ${width}px viewport`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator(".library-card").first()).toBeVisible();
    await expect.poll(() => page.locator("main").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test.describe("touch card controls", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test("actions remain visible and open without hover", async ({ page }) => {
    const closeNavigation = page.getByRole("button", { name: "Close navigation", exact: true });
    await expect(closeNavigation).toBeVisible();
    await closeNavigation.tap();
    const card = page.locator(".library-card").first();
    await expect(card.locator("button.library-card-actions")).toHaveCSS("opacity", "1");
    await expect(card.locator(".library-card-tag-control")).toHaveCSS("opacity", "1");
    await card.getByRole("button", { name: "1 tag" }).tap();
    await expect(card.getByRole("button", { name: "minimal", exact: true })).toBeVisible();
    await card.locator("button.library-card-actions").tap();
    await expect(page.getByRole("menuitem", { name: "Edit", exact: true })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Move to Trash", exact: true })).toBeInViewport();
  });

  test("list actions and selection work without hover", async ({ page }) => {
    await page.getByRole("button", { name: "Close navigation", exact: true }).tap();
    await page.getByRole("button", { name: "List view" }).tap();
    const row = page.locator(".library-list-row").first();
    await expect(row.locator("button.library-card-actions")).toHaveCSS("opacity", "1");
    await row.locator("label").filter({ has: page.getByRole("checkbox") }).click();
    await expect(row.getByRole("checkbox")).toBeChecked();
    await row.locator("label").filter({ has: page.getByRole("checkbox") }).click();
    await row.locator("button.library-card-actions").tap();
    await expect(page.getByRole("menuitem", { name: "Edit", exact: true })).toBeInViewport();
  });
});

test("list thumbnail and action placement mirror in RTL", async ({ page }) => {
  await page.getByRole("button", { name: "List view" }).click();
  const row = page.locator(".library-list-row").first();
  await row.hover();
  const ltrBounds = (await row.boundingBox())!;
  const ltrActions = (await row.locator("button.library-card-actions").boundingBox())!;
  const actionsEndInset = ltrBounds.x + ltrBounds.width - ltrActions.x - ltrActions.width;
  await page.evaluate(() => { document.documentElement.dir = "rtl"; });
  await row.hover();
  const bounds = (await row.boundingBox())!;
  const thumbnail = (await row.locator(".library-list-thumbnail").boundingBox())!;
  const actions = (await row.locator("button.library-card-actions").boundingBox())!;
  expect(thumbnail.x + thumbnail.width - bounds.x - bounds.width).toBeCloseTo(-8, 0);
  expect(Math.abs(actions.x - bounds.x - actionsEndInset)).toBeLessThanOrEqual(1);
  await row.locator("button.library-card-actions").click();
  await expect(page.getByRole("menuitem", { name: "Edit", exact: true })).toBeInViewport();
});

test("action controls mirror in RTL and respect reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => { document.documentElement.dir = "rtl"; });
  const card = page.locator(".library-card").first();
  await card.hover();
  const actions = card.locator("button.library-card-actions");
  await expect(actions).toHaveCSS("transition-duration", "0s");
  const cardBox = (await card.boundingBox())!;
  const triggerBox = (await actions.boundingBox())!;
  expect(triggerBox.x - cardBox.x).toBeCloseTo(22, 0);
  await actions.click();
  await expect(page.getByRole("menuitem", { name: "Edit", exact: true })).toBeInViewport();
});

test("large grids stay painted when card menus open after resizing", async ({ page }) => {
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>(resolve => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
    });
    const tx = db.transaction("items", "readwrite");
    const store = tx.objectStore("items");
    const templates = await new Promise<Record<string, unknown>[]>(resolve => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
    });
    for (let index = 0; index < 790; index++) {
      store.put({ ...templates[index % templates.length], id: `extra-${index}`, title: `Reference ${index}`, createdAt: -index });
    }
    await new Promise<void>(resolve => { tx.oncomplete = () => resolve(); });
    db.close();
  });
  await page.reload();

  for (const width of [2196, 975, 2196]) {
    await page.setViewportSize({ width, height: 1140 });
    const card = page.locator('[data-item-id="image"]');
    await card.hover();
    await expectCardsNotToOverlap(page);
    for (const button of ["left", "right"] as const) {
      await card.hover();
      // DOM visibility misses Chrome paint failures: compare the rendered pixels.
      const before = await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      if (button === "left") await card.locator("button.library-card-actions").click();
      else await card.click({ button, position: { x: 30, y: 35 } });
      const menu = page.getByRole("menu", { name: "Actions for Customer support", exact: true });
      await expect(menu).toBeVisible();
      const bounds = (await menu.boundingBox())!;
      const after = await sharp(await page.screenshot()).removeAlpha().raw().toBuffer();
      let changed = 0;
      let compared = 0;
      for (let y = 0; y < before.info.height; y++) {
        for (let x = 0; x < before.info.width; x++) {
          // Exclude the popup and its shadow; the library behind it must remain painted.
          if (x >= bounds.x - 24 && x <= bounds.x + bounds.width + 24 &&
              y >= bounds.y - 24 && y <= bounds.y + bounds.height + 24) continue;
          const offset = (y * before.info.width + x) * 3;
          compared++;
          if ([0, 1, 2].some(channel => Math.abs(before.data[offset + channel] - after[offset + channel]) > 12)) changed++;
        }
      }
      expect(changed / compared, `${width}px ${button}-click changed the library behind the menu`).toBeLessThan(0.01);
      await page.keyboard.press("Escape");
      await expect(menu).toBeHidden();
    }
  }
});

for (const button of ["left", "right"] as const) {
  test(`card menu stays in place through a held ${button} click`, async ({ page }) => {
    const card = page.locator('[data-item-id="note"]');
    const target = button === "left" ? card.locator("button.library-card-actions") : card;
    await card.hover();
    await target.hover();
    const bounds = (await target.boundingBox())!;
    const positions = page.evaluate(() => new Promise<{ x: number; y: number }[]>(resolve => {
      const frames: { x: number; y: number }[] = [];
      const start = performance.now();
      function sample(now: number) {
        const menu = document.querySelector('[role="menu"]');
        if (menu?.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) {
          // The popup scales in; its positioner holds the anchored placement.
          const { x, y } = menu.parentElement!.getBoundingClientRect();
          frames.push({ x, y });
        }
        if (now - start < 800) requestAnimationFrame(sample);
        else resolve(frames);
      }
      requestAnimationFrame(sample);
    }));
    await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + 20, { button, delay: 250 });
    const frames = await positions;
    expect(frames.length).toBeGreaterThan(1);
    expect(new Set(frames.map(({ x, y }) => `${x},${y}`)).size).toBe(1);
    await expect(page.getByRole("menuitem", { name: "Move to Trash", exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toBeHidden();
  });
}

for (const layout of ["Grid", "List"]) {
  test(`${layout.toLowerCase()} context menu searches, creates, and removes tags in place`, async ({ page }) => {
    await page.getByRole("button", { name: `${layout} view`, exact: true }).click();
    const item = page.locator('[data-item-id="note"]');
    await item.click({ button: "right", position: { x: 30, y: 35 } });
    await page.getByRole("menuitem", { name: "Tags", exact: true }).hover();
    const search = page.getByRole("menu", { name: "Tags", exact: true }).getByRole("textbox", { name: "Search tags", exact: true });
    await expect(search).toBeFocused();
    await search.fill("MINIMAL");
    const existing = page.getByRole("menuitemcheckbox", { name: "minimal", exact: true });
    await expect(existing).toHaveAttribute("aria-checked", "true");
    await expect(page.getByRole("menuitem", { name: /Create/ })).toHaveCount(0);
    await existing.click();
    await expect(existing).toHaveAttribute("aria-checked", "false");

    await search.fill("Reference notes");
    await page.getByRole("menuitem", { name: "Create “Reference notes”", exact: true }).click();
    await expect(page.getByRole("menuitemcheckbox", { name: "Reference notes", exact: true })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByRole("menuitem", { name: /Create/ })).toHaveCount(0);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await page.reload();
    await item.click({ button: "right", position: { x: 30, y: 35 } });
    await page.getByRole("menuitem", { name: "Tags", exact: true }).click();
    await search.fill("reference");
    await search.press("ArrowDown");
    const created = page.getByRole("menuitemcheckbox", { name: "Reference notes", exact: true });
    await expect(created).toBeFocused();
    await expect(created).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Enter");
    await expect(created).toHaveAttribute("aria-checked", "false");
  });
}

for (const layout of ["Grid", "List"]) {
  test(`${layout.toLowerCase()} card buttons and right click share quick collection actions`, async ({ page }) => {
    await page.getByRole("button", { name: `${layout} view`, exact: true }).click();
    const item = page.locator('[data-item-id="note"]');
    const trigger = item.getByRole("button", { name: "Actions for Design notes", exact: true });
    await item.hover();
    await trigger.click();
    const actions = page.getByRole("menu", { name: "Actions for Design notes", exact: true });
    await expect(actions).toBeVisible();
    const labels = await actions.getByRole("menuitem").allTextContents();
    expect(labels.at(-1)).toBe("Move to Trash");
    await expect(actions.getByRole("menuitem", { name: "Collections", exact: true })).toHaveCSS("cursor", "pointer");
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await item.click({ button: "right", position: { x: 30, y: 35 } });
    await expect(actions.getByRole("menuitem")).toHaveText(labels);
    await actions.getByRole("menuitem", { name: "Collections", exact: true }).hover();
    const search = page.getByRole("menu", { name: "Collections", exact: true }).getByRole("textbox");
    await expect(search).toBeFocused();
    await expect(search).toHaveCSS("cursor", "text");
    await expect(page.getByRole("menuitemradio", { name: "UI inspiration", exact: true })).toHaveAttribute("aria-checked", "true");
    await search.fill("Projects");
    await page.getByRole("menuitem", { name: "Create “Projects”", exact: true }).click();
    await expect(page.getByRole("menuitemradio", { name: "Projects", exact: true })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByRole("menuitem", { name: /Create/ })).toHaveCount(0);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await page.reload();
    await item.hover();
    await trigger.click();
    await actions.getByRole("menuitem", { name: "Collections", exact: true }).click();
    await expect(page.getByRole("menuitemradio", { name: "Projects", exact: true })).toHaveAttribute("aria-checked", "true");
    await search.fill("UI INSPIRATION");
    await expect(page.getByRole("menuitem", { name: /Create/ })).toHaveCount(0);
    await page.getByRole("menuitemradio", { name: "UI inspiration", exact: true }).click();
    await expect(page.getByRole("menuitemradio", { name: "UI inspiration", exact: true })).toHaveAttribute("aria-checked", "true");
    await search.fill("");
    await page.getByRole("menuitemradio", { name: "Unsorted", exact: true }).click();
    await expect(page.getByRole("menuitemradio", { name: "Unsorted", exact: true })).toHaveAttribute("aria-checked", "true");
    await page.reload();
    await page.getByRole("button", { name: "Unsorted", exact: true }).click();
    await expect(item).toBeVisible();
  });
}

test("sidebar right click shares collection actions with their button; tags offer only Delete", async ({ page }) => {
  // Only pinned collections have sidebar rows; this test exercises the row's menus.
  await seedPinnedCollections(page, ["c"]);
  await page.reload();
  const sidebar = page.getByRole("complementary", { name: "Sidebar" });
  const collection = sidebar.getByRole("button", { name: "UI inspiration", exact: true });
  await collection.hover();
  await sidebar.getByRole("button", { name: "UI inspiration actions", exact: true }).click();
  const menu = page.getByRole("menu", { name: "UI inspiration actions", exact: true });
  const labels = await menu.getByRole("menuitem").allTextContents();
  await page.keyboard.press("Escape");
  await collection.click({ button: "right" });
  await expect(menu.getByRole("menuitem")).toHaveText(labels);
  await expect(menu.getByRole("menuitem", { name: "Rename", exact: true })).toHaveCSS("cursor", "pointer");
  await menu.getByRole("menuitem", { name: "Rename", exact: true }).click();
  const rename = page.getByRole("textbox", { name: "Rename collection", exact: true });
  await expect(rename).toBeFocused();
  await rename.press("Escape");
  // Tags have no sidebar rows; their actions live in the jump palette's preview pane.
  const tagPreview = (await openJumpPalette(page, "Tags")).getByRole("complementary", { name: "Selected" });
  await expect(tagPreview.getByRole("heading", { name: "#minimal", exact: true })).toBeVisible();
  await expect(tagPreview.getByRole("button")).toHaveText(["Open", "Delete"]);
  await tagPreview.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Delete tag?", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Delete tag?", exact: true })).toHaveCount(0);
  await openJumpPalette(page, "Tags");
  await expect(jumpPalette(page).getByRole("option", { name: /minimal/ })).toBeVisible();
});

for (const layout of ["Grid", "List"]) {
  // Grid is the default layout, so it stands for library search in the smoke set.
  test(`${layout}: search highlights hidden notes and preview fields`, { tag: layout === "Grid" ? "@smoke" : [] }, async ({ page }, testInfo) => {
    await page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>(resolve => {
        const request = indexedDB.open("keepall");
        request.onsuccess = () => resolve(request.result);
      });
      const tx = db.transaction("items", "readwrite");
      const store = tx.objectStore("items");
      for (const id of ["link", "fallback"]) {
        const request = store.get(id);
        request.onsuccess = () => store.put({ ...request.result,
          noteContent: "Background context. ".repeat(30) + "Quartz layout A+B <img src=x> reference.",
          previewTitle: "BuriedPreview title", previewDescription: "Chromakey reference",
          ...(id === "fallback" ? { collectionIds: [], tagIds: [] } : {}),
        });
      }
      await new Promise<void>(resolve => { tx.oncomplete = () => resolve(); });
      db.close();
    });
    await page.goto("/?q=QUARTZ&collection=c&tag=t&type=link");
    await page.getByRole("button", { name: `${layout} view`, exact: true }).click();
    const search = page.getByRole("searchbox", { name: "Search", exact: true });
    const item = page.locator('[data-item-id="link"]');
    await expect(page.locator("[data-item-id]")).toHaveCount(1);
    await expect(item.locator(".search-excerpt")).toContainText("My note:");
    await expect(item.locator(".search-excerpt mark")).toHaveText("Quartz");
    await expect(item.locator(".search-excerpt img")).toHaveCount(0);
    await search.fill("a+b");
    await expect(item.locator(".search-excerpt mark")).toHaveText("A+B");
    await search.fill("BuriedPreview");
    await expect(item.locator(".search-excerpt")).toContainText("Preview title:");
    await expect(item.locator(".search-excerpt mark")).toHaveText("BuriedPreview");
    await search.fill("Chromakey");
    await expect(item.locator("mark").first()).toHaveText("Chromakey");
    if (layout === "Grid") await expect(item.locator(".search-excerpt")).toBeHidden();
    else await expect(item.locator(".search-excerpt")).toContainText("Preview:");
    await search.fill("quartz");
    for (const theme of ["light", "dark"]) {
      if (await page.locator("html").getAttribute("data-theme") !== theme) {
        await page.getByRole("button", { name: "Theme", exact: true }).click();
      }
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await page.screenshot({ path: testInfo.outputPath(`${layout}-${theme}-search.png`) });
    }
    await item.getByRole("link", { name: /Open notes for/ }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/items\/link/);
    const viewer = page.getByRole("dialog", { name: "Full item view" });
    await expect(viewer).toBeVisible();
    // The item opens over the library, which keeps its search; Back closes the viewer a moment after the URL changes.
    await page.goBack();
    await expect(viewer).toHaveCount(0);
    await expect(search).toHaveValue("quartz");
    await search.fill("no-such-saved-phrase");
    await expect(page.locator("[data-item-id]")).toHaveCount(0);
    await search.fill("");
    await expect(page.locator("mark.search-highlight, .search-excerpt")).toHaveCount(0);
  });
}

test("search excerpts survive virtualized layout changes and clipped titles", async ({ page }, testInfo) => {
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>(resolve => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => resolve(request.result);
    });
    const tx = db.transaction("items", "readwrite");
    const store = tx.objectStore("items");
    const request = store.get("image");
    request.onsuccess = () => {
      for (let index = 0; index < 790; index++) store.put({ ...request.result, id: `search-${index}`, createdAt: index + 10,
        title: index === 789 ? "A long saved image title with plenty of detail before the important word ends with Needle" : "",
        caption: index === 789 ? "" : "Context. ".repeat(60) + "Needle in this caption.",
      });
      store.put({ ...request.result, title: "", caption: "", tagIds: ["t"] });
    };
    await new Promise<void>(resolve => { tx.oncomplete = () => resolve(); });
    db.close();
  });
  await page.goto("/?q=Needle");
  const search = page.getByRole("searchbox", { name: "Search", exact: true });
  for (const width of [975, 2196, 390, 975]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator('.library-sidebar-desktop')).toHaveCount(width < 768 ? 0 : 1);
    const closeNavigation = page.getByRole("button", { name: "Close navigation", exact: true });
    if (await closeNavigation.isVisible()) await closeNavigation.click();
    await expect(closeNavigation).toBeHidden();
    for (const layout of ["Grid", "List"]) {
      await page.getByRole("button", { name: `${layout} view`, exact: true }).click();
      const item = page.locator('[data-item-id="search-788"]');
      await expect(item.locator(".search-excerpt mark")).toBeVisible();
      await expect(item.locator(".search-excerpt mark")).toHaveText("Needle");
      expect(await page.locator("[data-item-id]").count()).toBeLessThan(790);
      await expect.poll(() => page.locator("main").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      if (layout === "Grid") await expectCardsNotToOverlap(page);
      if (layout === "List" && width === 975) await expect(page.locator('[data-item-id="search-789"] .search-excerpt')).toBeVisible();
    }
  }
  await search.fill("minimal");
  await page.getByRole("button", { name: "Grid view", exact: true }).click();
  // Return the original, untitled image to the first result without changing its content.
  await page.goto("/?q=minimal&sort=oldest");
  const image = page.locator('[data-item-id="image"]');
  await expect(image.locator(".search-excerpt")).toContainText("Tag:");
  await expect(image.locator(".search-excerpt mark")).toHaveText("minimal");
  await page.screenshot({ path: testInfo.outputPath("search-tag-image.png") });
  await search.fill("");
  await expect(page.locator(".search-excerpt")).toHaveCount(0);
});
