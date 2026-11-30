import { expect, test } from "@playwright/test";
import { jumpPalette, openJumpPalette } from "./jump-palette";

test.use({ serviceWorkers: "block" });

test("toolbar dropdowns separate hovered and selected options", async ({ page }, testInfo) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
  for (const theme of ["light", "dark"]) {
    if (await page.locator("html").getAttribute("data-theme") !== theme) await page.getByRole("button", { name: "Theme", exact: true }).click();
    for (const name of ["Sort library", "Filter by type"]) {
      const trigger = page.getByRole("combobox", { name: new RegExp(`^${name}:`) });
      await trigger.click();
      const menu = page.getByRole("listbox", { name });
      const options = menu.getByRole("option");
      // Filter by type is multi-select (cd584e5): it stays open and a second click would toggle
      // the option off again. Sort closes, so reopen it only after the closing popup has
      // unmounted, or the click lands mid-exit.
      if (name === "Sort library") {
        await options.nth(1).click();
        await expect(menu).toBeHidden();
        await trigger.click();
      } else if (await options.nth(1).getAttribute("aria-selected") !== "true") {
        await options.nth(1).click();
      }
      await options.first().hover();
      await expect(options.nth(1)).toHaveAttribute("aria-selected", "true");
      // Measure after the popup's scale-in entrance settles.
      await expect.poll(() => menu.evaluate(element => element.closest(".ui-menu-popup")!.getAnimations().length)).toBe(0);
      const first = (await options.first().boundingBox())!;
      const second = (await options.nth(1).boundingBox())!;
      expect(second.y - first.y - first.height).toBe(4);
      // Toolbar select options are compact (28px) on fine pointers and 40px on coarse ones.
      await expect(options.first()).toHaveCSS("min-height", "28px");
      await menu.screenshot({ path: testInfo.outputPath(`${theme}-${name}.png`) });
      await page.keyboard.press("Escape");
    }
  }
});

test("layout switch slides one inset thumb and respects reduced motion", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
  const control = page.getByRole("group", { name: "Library layout" });
  const thumb = control.locator(".library-layout-thumb");
  await expect(thumb).toHaveCount(1);
  expect(await control.boundingBox()).toMatchObject({ width: 88, height: 44 });
  expect(await thumb.boundingBox()).toMatchObject({ width: 42, height: 40 });
  await expect(control).toHaveCSS("border-radius", "999px");
  await expect(thumb).toHaveCSS("border-radius", "999px");
  if (await page.evaluate(() => CSS.supports("corner-shape", "squircle"))) {
    await expect(control).toHaveCSS("corner-shape", "superellipse(1.5)");
    await expect(thumb).toHaveCSS("corner-shape", "superellipse(1.5)");
  }
  await expect(thumb).toHaveCSS("transition-property", "transform");
  await expect(thumb).toHaveCSS("transition-duration", "0.18s");
  for (const theme of ["light", "dark"]) {
    const toggle = page.getByRole("button", { name: "Theme", exact: true });
    if ((await toggle.getAttribute("aria-pressed")) !== String(theme === "dark")) await toggle.click();
    for (const layout of ["List", "Grid"]) {
      const button = control.getByRole("button", { name: `${layout} view` });
      await button.click();
      await expect(button).toHaveAttribute("aria-pressed", "true");
      await expect.poll(async () => Math.round((await thumb.boundingBox())!.x - (await control.boundingBox())!.x))
        .toBe(layout === "List" ? 44 : 2);
      await control.screenshot({ path: testInfo.outputPath(`${theme}-${layout}.png`) });
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(thumb).toHaveCSS("transition-duration", "0s");
  await control.getByRole("button", { name: "List view" }).focus();
  await page.keyboard.press("Enter");
  await expect(control.getByRole("button", { name: "List view" })).toHaveAttribute("aria-pressed", "true");
});

test("shared controls use flat surfaces in both themes", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
  for (const theme of ["light", "dark"]) {
    const toggle = page.getByRole("button", { name: "Theme", exact: true });
    if ((await toggle.getAttribute("aria-pressed")) !== String(theme === "dark")) await toggle.click();
    await expect(page.locator(".library-panel")).toHaveCSS("background-color", theme === "light" ? "oklch(0.969593 0.00264729 106.449)" : "oklch(0.164205 0.00207156 286.169)");
    for (const name of ["Theme", "Save item", "Collapse", "Filter by type", "Sort library"]) {
      const button = name === "Filter by type" || name === "Sort library"
        ? page.getByRole("combobox", { name: new RegExp(`^${name}:`) })
        : page.getByRole("button", { name, exact: true });
      // The primary action keeps its small resting shadow (see AGENTS.md "Primary action color").
      await expect(button).toHaveCSS("box-shadow", name === "Save item"
        ? `oklch(0 0 0 / ${theme === "light" ? "0.1" : "0.32"}) 0px 1px 2px 0px`
        : "none");
      await expect(button).toHaveCSS("border-radius", "999px");
      if (await page.evaluate(() => CSS.supports("corner-shape", "squircle"))) {
        await expect(button).toHaveCSS("corner-shape", "superellipse(1.5)");
      }
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(40);
    }
    const saveItem = page.getByRole("button", { name: "Save item", exact: true });
    await expect(saveItem).toHaveCSS("padding-left", "12px");
    await expect(saveItem).toHaveCSS("padding-right", "16px");
    const search = page.getByRole("searchbox", { name: "Search", exact: true });
    await expect(search).toHaveCSS("box-shadow", "none");
    await expect(search).toHaveCSS("border-radius", "999px");
    if (await page.evaluate(() => CSS.supports("corner-shape", "squircle"))) {
      await expect(search).toHaveCSS("corner-shape", "superellipse(1.5)");
    }
    expect((await search.boundingBox())!.width).toBe(250);
    // Collections are searched in the jump palette, whose field sits flat on the popup surface.
    const palette = await openJumpPalette(page, "Collections");
    const folderSearch = palette.getByRole("combobox", { name: "Search collections and tags" });
    await expect(folderSearch).toHaveAttribute("placeholder", "Jump to a collection or tag…");
    await expect(folderSearch).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(folderSearch).toHaveCSS("box-shadow", "none");
    await page.keyboard.press("Escape");
    await expect(palette).toHaveCount(0);
  }
});

test("theme toggles between light and dark and survives reload", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const theme = page.getByRole("button", { name: "Theme" });
  await expect(page.getByRole("combobox", { name: "Theme" })).toHaveCount(0);
  await expect(theme).toHaveAttribute("aria-pressed", "false");
  const panel = page.getByRole("main").locator("..");
  await expect(panel).toHaveCSS("background-color", "oklch(0.969593 0.00264729 106.449)");
  await theme.click();
  await expect(panel).toHaveCSS("background-color", "oklch(0.164205 0.00207156 286.169)");
  await page.reload();
  await expect(theme).toHaveAttribute("aria-pressed", "true");
  await expect(panel).toHaveCSS("background-color", "oklch(0.164205 0.00207156 286.169)");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(panel).toHaveCSS("background-color", "oklch(0.164205 0.00207156 286.169)");
  await theme.click();
  await expect(theme).toHaveAttribute("aria-pressed", "false");
  await expect(panel).toHaveCSS("background-color", "oklch(0.969593 0.00264729 106.449)");
  await page.getByRole("button", { name: "Save item", exact: true }).click();
  await page.getByLabel("Link, note, or image").fill("Theme review note");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("main").getByText("Theme review note", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("saved dark theme applies before the React bundles arrive", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Theme" }).click();
  await page.route("**/_next/static/**/*.js", (route) => route.abort());
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("body")).toHaveCSS("background-color", "oklch(0.164205 0.00207156 286.169)");
});

for (const width of [320, 768, 1024, 1440]) {
  test(`shell controls remain reachable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    // Below 768px a fresh load opens the sidebar as a modal navigation dialog, which hides the library.
    if (width < 768) await page.getByRole("dialog", { name: "Sidebar navigation" }).getByRole("button", { name: "Close navigation", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
    const close = page.getByRole("button", { name: "Collapse", exact: true });
    if (width >= 768 && await close.isVisible()) await close.click();
    const theme = page.getByRole("button", { name: "Theme" });
    if ((await theme.getAttribute("aria-pressed")) === "false") await theme.click();
    await theme.focus();
    await expect(theme).toBeFocused();
    const typeFilter = page.getByRole("combobox", { name: /^Filter by type:/ });
    await typeFilter.click();
    await page.getByRole("option", { name: /Images/ }).click();
    await expect(typeFilter).toHaveAttribute("aria-label", "Filter by type: Images");
    await page.getByRole("combobox", { name: /^Sort library:/ }).click();
    await expect(page.getByRole("option", { name: "Oldest first" })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "List view" }).click();
    await expect(page.getByRole("button", { name: "List view" })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Expand", exact: true }).click();
    const sidebar = width < 768 ? page.getByRole("dialog", { name: "Sidebar navigation" }) : page.getByRole("complementary", { name: "Sidebar" });
    await expect(sidebar.getByRole("button", { name: "Tags", exact: true })).toBeInViewport();
    await expect(sidebar.getByText("Pin a collection to keep it here.", { exact: true })).toBeInViewport();
    // The Collections row opens the jump palette, which must fit the viewport too.
    const palette = await openJumpPalette(page, "Collections", sidebar);
    await expect(palette.getByRole("button", { name: "All collections", exact: true })).toBeInViewport();
    await expect(palette.getByRole("button", { name: "All tags", exact: true })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    await page.keyboard.press("Escape");
    await expect(jumpPalette(page)).toHaveCount(0);
    await sidebar.getByRole("button", { name: "All items", exact: true }).click();
    const overflowing = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    expect(overflowing).toBe(false);
    await expect(page.getByRole("button", { name: "Save item", exact: true })).toBeInViewport();
  });
}

test("a populated grid fits the narrow content panel", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Close navigation", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Close navigation", exact: true }).click();
  await page.getByRole("button", { name: "Save item", exact: true }).click();
  await page.getByLabel("Link, note, or image").fill("A narrow-screen note");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("main").getByText("A narrow-screen note", { exact: true })).toBeVisible();
  await expect.poll(() => page.getByRole("main").evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
});

test("desktop shell keeps search and view controls inside the inset panel", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1120 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
  const panel = page.getByRole("main").locator("..");
  const bounds = await panel.boundingBox();
  // Runtime storage/offline notices sit above the shell, outside the design frame.
  const shellTop = (await panel.locator("..").boundingBox())!.y;
  expect(bounds).toMatchObject({ x: 256, y: shellTop + 10, width: 1174, height: 1100 - shellTop });
  await expect(panel).toHaveCSS("border-radius", "32px");
  // Every top-bar control is the lg size (44px): the sidebar toggle, the search field and the view controls share one row.
  const collapseBounds = (await page.getByRole("button", { name: "Collapse", exact: true }).boundingBox())!;
  const searchBounds = (await page.getByRole("searchbox", { name: "Search", exact: true }).boundingBox())!;
  const layoutBounds = (await page.getByRole("group", { name: "Library layout" }).boundingBox())!;
  const sortBounds = (await page.getByRole("combobox", { name: /^Sort library:/ }).boundingBox())!;
  expect(collapseBounds).toMatchObject({ x: bounds!.x + 24, y: bounds!.y + 24, width: 44, height: 44 });
  expect(searchBounds).toMatchObject({ x: collapseBounds.x + collapseBounds.width + 12, y: collapseBounds.y, width: 250, height: collapseBounds.height });
  expect(layoutBounds).toMatchObject({ width: 88, height: 44 });
  expect(sortBounds).toMatchObject({ y: collapseBounds.y, width: 44, height: 44 });
  expect(layoutBounds.y).toBe(sortBounds.y);
  expect(layoutBounds.x).toBeGreaterThanOrEqual(sortBounds.x + sortBounds.width);
  expect(sortBounds.x).toBeGreaterThanOrEqual(searchBounds.x + searchBounds.width);
  expect(layoutBounds.x + layoutBounds.width).toBeLessThanOrEqual(bounds!.x + bounds!.width);
  await page.getByRole("button", { name: "Collapse", exact: true }).click();
  await expect.poll(async () => (await panel.boundingBox())?.x).toBe(56);
  await expect(page.getByRole("combobox", { name: /^Filter by type:/ })).toBeVisible();
  await page.getByRole("button", { name: "Expand", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await panel.boundingBox())?.x).toBe(256);
});
