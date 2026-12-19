import { expect, test as base } from "@playwright/test";
import sharp from "sharp";

const publicRoutes = [
  "/about", "/help", "/contact", "/changelog", "/privacy", "/blog",
  "/blog/design-reference-library", "/blog/browser-bookmarks",
  "/blog/project-research", "/blog/searchable-screenshots",
  "/blog/local-first-bookmark-manager", "/blog/keepall-vs-raindrop", "/blog/keepall-vs-mymind",
  "/blog/keepall-vs-are-na", "/blog/keepall-vs-eagle", "/blog/keepall-vs-milanote",
  "/help/search", "/help/documents", "/help/preview", "/help/notes",
];
const informationLinks = [
  ["Contact", "/contact"], ["Changelog", "/changelog"], ["Privacy", "/privacy"],
] as const;

const test = base.extend<{ browserErrors: string[]; expectedContactRateLimit: boolean }>({
  expectedContactRateLimit: [false, { option: true }],
  browserErrors: [async ({ page, expectedContactRateLimit }, use) => {
    const errors: string[] = [];
    // Vercel provides this script on deployment; a local Next server has no endpoint.
    await page.route("**/_vercel/insights/script.js", route => route.fulfill({
      contentType: "application/javascript",
      body: "",
    }));
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => {
      if (message.type() !== "error") return;
      const expectedRejection = expectedContactRateLimit
        && message.location().url.endsWith("/api/contact")
        && message.text() === "Failed to load resource: the server responded with a status of 429 (Too Many Requests)";
      if (!expectedRejection) errors.push(message.text());
    });
    await use(errors);
    expect(errors, "browser errors").toEqual([]);
  }, { auto: true }],
});

// The production service worker fetches subresources itself, which bypasses
// page.route (and the Vercel script stub above).
test.use({ serviceWorkers: "block" });

for (const width of [320, 390, 580, 768, 1024, 1440]) {
  test(`header links fit and Contact works by keyboard at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about");
    const header = page.locator(".ka-header");
    const contact = header.getByRole("link", { name: "Contact", exact: true });
    await expect(contact).toBeInViewport();
    await expect(header.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Contact", exact: true })).toBeVisible();
    await expect(contact).not.toHaveClass(/ka-header-open|ka-button/);
    await expect(contact).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    const headerBox = await header.boundingBox();
    expect(headerBox).not.toBeNull();
    for (const link of await header.getByRole("link").all()) {
      if (!await link.isVisible()) continue;
      const box = await link.boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(headerBox!.x);
      expect(box!.x + box!.width).toBeLessThanOrEqual(headerBox!.x + headerBox!.width);
      expect(box!.y).toBeGreaterThanOrEqual(headerBox!.y);
      expect(box!.y + box!.height).toBeLessThanOrEqual(headerBox!.y + headerBox!.height);
    }
    for (let tab = 0; tab < 12; tab += 1) {
      await page.keyboard.press("Tab");
      if (await contact.evaluate(element => element === document.activeElement)) break;
    }
    await expect(contact).toBeFocused();
    await expect(contact).toHaveCSS("outline-style", "solid");
    await page.screenshot({ path: testInfo.outputPath(`about-header-${width}.png`) });
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/contact$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Let's hear from you.");
    await expect(page.getByRole("form", { name: "Contact Keepall" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Open GitHub draft" })).toHaveAttribute("href", /^https:\/\/github\.com\/MedLines\/keepall\/issues\/new\?/);
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
    await page.screenshot({ path: testInfo.outputPath(`contact-${width}.png`), fullPage: true });
  });
}

test("text-only website buttons have balanced padding", async ({ page }) => {
  for (const route of publicRoutes) {
    await page.goto(route);
    for (const button of await page.locator('main .ka-button:not(:has(svg))').all()) {
      const padding = await button.evaluate(element => {
        const style = getComputedStyle(element);
        return { left: style.paddingLeft, right: style.paddingRight };
      });
      expect(padding.left, `${route}: ${await button.textContent()}`).toBe(padding.right);
    }
  }
});

test("About and Contact buttons leave less space beside their icons", async ({ page }) => {
  await page.setViewportSize({ width: 1707, height: 825 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const route of ["/about", "/contact"]) {
    await page.goto(route);
    const buttons = page.locator(".ka-header-open, .ka-button:has(> svg:last-child):not(:has(> svg:only-child)):not(:has(> .ka-chrome-mark))");
    expect(await buttons.count()).toBeGreaterThan(0);
    for (const button of await buttons.all()) {
      const padding = await button.evaluate(element => {
        const style = getComputedStyle(element);
        return { text: parseFloat(style.paddingLeft), icon: parseFloat(style.paddingRight), gap: parseFloat(style.columnGap) };
      });
      expect(padding.icon, `${route}: ${await button.textContent()}`).toBeLessThan(padding.text);
      expect(padding.gap, `${route}: ${await button.textContent()}`).toBeLessThanOrEqual(8);
    }
  }
});

test("Contact has an inset Topic arrow and matching report actions", async ({ page }) => {
  await page.setViewportSize({ width: 1707, height: 825 });
  await page.goto("/contact");
  const topic = page.getByRole("combobox", { name: "Topic", exact: true });
  const inset = await topic.evaluate(element => {
    const style = getComputedStyle(element);
    const arrow = element.querySelector("svg")!.getBoundingClientRect();
    const select = element.getBoundingClientRect();
    return { text: parseFloat(style.paddingLeft), arrow: select.right - arrow.right, pointerEvents: getComputedStyle(element.querySelector("svg")!).pointerEvents };
  });
  expect(Math.abs(inset.text - inset.arrow)).toBeLessThanOrEqual(1);
  expect(inset.arrow).toBeGreaterThanOrEqual(12);
  expect(inset.pointerEvents).toBe("none");
  await topic.click();
  await page.getByRole("option", { name: "Bug report", exact: true }).click();
  await expect(topic).toContainText("Bug report");
  await expect(page.getByLabel("Browser and device")).toBeVisible();
  const copy = page.getByRole("button", { name: "Copy report" });
  const github = page.getByRole("link", { name: "Open GitHub draft" });
  for (const action of [copy, github]) await expect(action).toHaveClass(/ka-button/);
  const appearance = async (element: typeof copy) => element.evaluate(button => {
    const style = getComputedStyle(button);
    return { radius: style.borderRadius, corner: style.getPropertyValue("corner-shape"), background: style.backgroundImage, height: button.getBoundingClientRect().height, margin: style.marginTop };
  });
  expect(await appearance(copy)).toEqual(await appearance(github));
  for (const control of [copy, github, page.getByRole("button", { name: "Send message" }), page.locator(".ka-header-open")]) {
    await expect(control).toHaveCSS("border-radius", "999px");
    const corner = await control.evaluate(element => getComputedStyle(element).getPropertyValue("corner-shape"));
    if (corner) expect(corner).toBe("round");
  }
});

test("Contact keeps unsent bug reports available without email setup", async ({ page, context, browserName }) => {
  if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const submissions: string[] = [];
  page.on("request", request => {
    if (request.method() === "POST" && request.url().endsWith("/api/contact")) submissions.push(request.url());
  });
  await page.goto("/contact");
  await expect(page.getByText("Email sending isn't available yet.", { exact: false })).toBeVisible();
  await page.getByLabel("Name", { exact: true }).fill("Preview tester");
  await page.getByLabel("Email", { exact: true }).fill("preview@example.com");
  await page.getByRole("combobox", { name: "Topic", exact: true }).click();
  await page.getByRole("option", { name: "Bug report", exact: true }).click();
  await page.getByLabel("Message", { exact: true }).fill("The bookmark import stopped.");
  await page.getByLabel("Browser and device").fill("Firefox on Android");
  await page.getByLabel("Steps to reproduce").fill("Choose Bulk import and select a bookmarks file.");
  await page.getByLabel("Expected result").fill("The bookmarks appear in my library.");
  await page.getByLabel("Actual result").fill("The import closes before completing.");
  await expect(page.getByRole("button", { name: "Send message" })).toBeDisabled();
  await page.getByRole("button", { name: "Copy report" }).click();
  await expect(page.getByText(/Report copied\. Review it before posting publicly\.|Select the report below and copy it\./)).toBeVisible();
  const report = page.getByRole("textbox", { name: "Report to copy" });
  if (!await report.isVisible()) await page.getByText("Review report", { exact: true }).click();
  await expect(report).toHaveValue(/Firefox on Android/);
  await expect(report).toHaveValue(/The import closes before completing/);
  await expect(report).not.toHaveValue(/preview@example\.com|Preview tester/);
  const github = new URL((await page.getByRole("link", { name: "Open GitHub draft" }).getAttribute("href"))!);
  expect(github.searchParams.get("body")).toContain("The bookmark import stopped.");
  expect(github.searchParams.get("body")).not.toContain("preview@example.com");
  expect(submissions).toEqual([]);
});

test("Contact validates required fields and confirms only accepted submission", { tag: "@smoke" }, async ({ page }) => {
  let posted: Record<string, string> | undefined;
  await page.route("**/api/contact", async route => {
    if (route.request().method() === "GET") {
      await route.fulfill({ json: { available: true } });
    } else {
      posted = route.request().postDataJSON();
      await route.fulfill({ json: { accepted: true } });
    }
  });
  await page.goto("/contact");
  const submit = page.getByRole("button", { name: "Send message" });
  await expect(submit).toBeEnabled();
  await submit.click();
  expect(posted).toBeUndefined();
  await page.getByLabel("Name", { exact: true }).fill("Preview tester");
  await page.getByLabel("Email", { exact: true }).fill("preview@example.com");
  await page.getByLabel("Message", { exact: true }).fill("Thanks for adding bookmark imports.");
  await submit.click();
  await expect(page.locator("[data-sonner-toast]")).toContainText("Message sent.");
  await expect(page.getByRole("button", { name: "Message submitted" })).toBeDisabled();
  expect(posted).toMatchObject({ email: "preview@example.com", topic: "help", message: "Thanks for adding bookmark imports." });
});

test("every Help guide has a loaded preview image", async ({ page }) => {
  await page.goto("/help");
  const previews = page.locator(".kh-guide-thumbnail > img");
  await expect(page.locator('.kh-guide-row[href="/help/install-keepall"] .kh-install-compact')).toBeVisible();
  expect(await previews.count()).toBeGreaterThan(0);
  for (const preview of await previews.all()) {
    await preview.scrollIntoViewIfNeeded();
    await expect(preview).toHaveAttribute("src", /\S/);
    await expect.poll(() => preview.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
});

for (const width of [320, 1440]) {
  test(`public pages scroll to their footer without overflow at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const route of publicRoutes) {
      const response = await page.goto(route);
      expect(response!.status(), route).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route).toBe(true);
      const footer = page.getByRole("navigation", { name: "Footer navigation" });
      await footer.getByRole("link").last().scrollIntoViewIfNeeded();
      await expect(footer.getByRole("link").last(), route).toBeInViewport();
      expect(await page.evaluate(() => scrollY), route).toBeGreaterThan(0);
      for (const [name, href] of informationLinks) {
        await expect(footer.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
      }
      await expect(footer.getByRole("link", { name: "Blog", exact: true })).toHaveAttribute("href", "/blog");
      await page.screenshot({ path: testInfo.outputPath(`${route.slice(1).replaceAll("/", "-")}-footer-${width}.png`) });
    }
  });
}

test("Settings and the library expose the public information links", { tag: "@smoke" }, async ({ page }) => {
  await page.goto("/settings");
  const information = page.getByRole("navigation", { name: "Support and information" });
  for (const [name, href] of informationLinks) {
    const link = information.getByRole("link", { name, exact: true });
    await expect(link).toHaveAttribute("href", href);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await page.goBack();
    await expect(information).toBeVisible();
  }
  await expect(page.getByRole("link", { name: "Privacy and network requests", exact: true })).toHaveAttribute("href", "/privacy");
  await page.goto("/");
  await page.getByRole("link", { name: "Keepall home", exact: true }).click({ button: "right" });
  const menu = page.getByRole("menu", { name: "Keepall navigation" });
  await expect(menu).toBeVisible();
  for (const [name, href] of informationLinks) {
    await expect(menu.getByRole("menuitem", { name, exact: true })).toHaveAttribute("href", href);
  }
});

test("blog articles are linked, show actual screenshots, and link to valid Help anchors", async ({ page, request }, testInfo) => {
  await page.goto("/blog");
  const thumbnails = page.locator(".kb-post-thumbnail img");
  await expect(thumbnails).toHaveCount(10);
  for (const thumbnail of await thumbnails.all()) {
    await thumbnail.scrollIntoViewIfNeeded();
    await expect.poll(() => thumbnail.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  const helpAnchors = new Set<string>();
  for (const slug of ["design-reference-library", "browser-bookmarks", "project-research", "searchable-screenshots", "local-first-bookmark-manager", "keepall-vs-raindrop", "keepall-vs-mymind", "keepall-vs-are-na", "keepall-vs-eagle", "keepall-vs-milanote"]) {
    const link = page.locator(`.kb-post-list a[href="/blog/${slug}"]`);
    await expect(link).toHaveCount(1);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`/blog/${slug}$`));
    const screenshots = page.locator("main figure img");
    expect(await screenshots.count()).toBeGreaterThan(0);
    for (const screenshot of await screenshots.all()) {
      await screenshot.scrollIntoViewIfNeeded();
      await expect.poll(() => screenshot.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      await expect(screenshot).toHaveAttribute("alt", /\S/);
    }
    for (const href of await page.locator('main a[href^="/help/"]').evaluateAll(links => links.map(link => link.getAttribute("href")!))) {
      helpAnchors.add(href);
    }
    await page.keyboard.press("Control+Home");
    await page.screenshot({ path: testInfo.outputPath(`blog-${slug}.png`), fullPage: true });
    await page.goto("/blog");
  }
  expect(helpAnchors.size).toBeGreaterThan(0);
  for (const href of helpAnchors) {
    const response = await request.get(href.split("#")[0]);
    expect(response.status(), href).toBe(200);
    await page.goto(href);
    const hash = new URL(page.url()).hash.slice(1);
    if (hash) await expect(page.locator(`[id="${hash}"]`), href).toBeVisible();
  }
});

test("public content links resolve and in-page targets exist", { tag: "@smoke" }, async ({ page, request }) => {
  const links = new Set<string>();
  for (const route of [...publicRoutes, "/extension-privacy"]) {
    await page.goto(route);
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
    await expect(page.locator('a[href^="/press"]')).toHaveCount(0);
    for (const href of await page.locator('main a[href^="/"], main a[href^="#"]').evaluateAll(elements =>
      elements.map(element => element.getAttribute("href")!)
    )) {
      links.add(href.startsWith("#") ? route + href : href);
    }
  }
  for (const href of links) {
    const url = new URL(href, "http://localhost:3114");
    const response = await request.get(url.pathname + url.search);
    expect(response.status(), href).toBe(200);
    if (url.hash) {
      const id = decodeURIComponent(url.hash.slice(1));
      if (url.pathname === "/settings") {
        await page.goto(href);
        await expect(page.locator(`[id="${id}"]`), href).toBeVisible();
      } else {
        expect(await response.text(), href).toContain(`id="${id}"`);
      }
    }
  }
});

test("titles, descriptions and share images are usable on every public route", { tag: "@smoke" }, async ({ page, request }) => {
  const imagePaths = new Set<string>();
  for (const route of ["/", ...publicRoutes]) {
    await page.goto(route);
    await expect(page).toHaveTitle(/Keepall/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /\S.{30,}/);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /\S.{10,}/);
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", /\S.{30,}/);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
    for (const selector of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
      const url = new URL((await page.locator(selector).getAttribute("content"))!);
      expect(url.protocol).toBe("https:");
      expect(url.hostname).toBe("www.keepall.app");
      imagePaths.add(url.pathname + url.search);
    }
    await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute("content", "1200");
    await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute("content", "630");
  }
  for (const path of imagePaths) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers()["content-type"]).toMatch(/^image\//);
    const bytes = await response.body();
    expect(bytes.byteLength).toBeLessThan(5 * 1024 * 1024);
    const dimensions = await sharp(bytes).metadata();
    expect(dimensions.width).toBe(1200);
    expect(dimensions.height).toBe(630);
  }
});

for (const width of [390, 1707]) {
  test(`About preserves the stack and uses seven live demos in an asymmetric bento at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 825 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about");
    await expect(page.locator(".ka-stack .ka-feature-card")).toHaveCount(3);
    await expect(page.locator(".ka-bento-card")).toHaveCount(10);
    await expect(page.locator(".ka-bento-visual [data-feature-demo]")).toHaveCount(10);
    await expect(page.locator('.ka-bento-visual img[src*="/details/"]')).toHaveCount(0);
    if (width === 1707) {
      const reading = (await page.locator(".ka-bento-reading").boundingBox())!;
      const images = (await page.locator(".ka-bento-images").boundingBox())!;
      const notes = (await page.locator(".ka-bento-notes").boundingBox())!;
      const video = (await page.locator(".ka-bento-video").boundingBox())!;
      const preview = (await page.locator(".ka-bento-preview").boundingBox())!;
      const importing = (await page.locator(".ka-bento-import").boundingBox())!;
      const pdf = (await page.locator(".ka-bento-pdf").boundingBox())!;
      expect(Math.abs(reading.y - pdf.y)).toBeLessThan(2);
      expect(Math.abs(reading.width - pdf.width)).toBeLessThan(2);
      expect(pdf.x).toBeGreaterThan(reading.x + reading.width);
      expect(images.width).toBeGreaterThan(notes.width);
      expect(images.y).toBeGreaterThan(reading.y + reading.height);
      expect(Math.abs(video.y - preview.y)).toBeLessThan(2);
      expect(Math.abs(video.y - importing.y)).toBeLessThan(2);
    }
    await expect(page.locator(".ka-gallery-tabs button")).toHaveCount(4);
    await expect(page.locator("#agents [data-feature-demo=agent]")).toHaveCount(1);
    for (const id of ["reading", "image-tools", "extension", "your-library", "agents"]) {
      const card = page.locator(`#${id}`);
      await expect(card).toHaveCount(1);
      await card.evaluate(element => element.scrollIntoView({ block: "start" }));
      const header = (await page.locator(".ka-header").boundingBox())!;
      expect((await card.locator("h3").boundingBox())!.y).toBeGreaterThan(header.y + header.height);
    }
    for (const tile of await page.locator(".ka-bento-card").all()) {
      await tile.scrollIntoViewIfNeeded();
      const bounds = (await tile.boundingBox())!;
      for (const text of await tile.locator(".ka-bento-copy > *").all()) {
        const box = (await text.boundingBox())!;
        expect(box.x - bounds.x).toBeGreaterThanOrEqual(20);
        expect(bounds.x + bounds.width - box.x - box.width).toBeGreaterThanOrEqual(20);
        expect(box.y + box.height).toBeLessThan(bounds.y + bounds.height);
      }
      for (const image of await tile.locator("img").all()) {
        await expect.poll(() => image.evaluate(element => (element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
        if (await image.evaluate(element => element.parentElement!.classList.contains("ka-bento-visual"))) {
          await expect(image).toHaveCSS("object-fit", "contain");
        }
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

for (const width of [390, 1707]) {
  test(`Live About demos respond to sample interactions at ${width}px`, async ({ page, context, browserName }) => {
    await page.setViewportSize({ width, height: 825 });
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
    if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/about");
    const search = page.getByRole("region", { name: "Search a sample library", exact: true });
    await search.getByRole("button", { name: "notes", exact: true }).click();
    await expect(search.locator(".ka-search-demo-results > li")).toHaveCount(1);
    await search.getByRole("button", { name: "Preview Website project" }).click();
    await expect(search.getByRole("region", { name: "Sample item preview" })).toContainText("Collect layout references.");
    await search.getByRole("button", { name: "Back to results" }).click();
    await search.getByRole("searchbox").fill("nomatchhere");
    await expect(search.getByText("No matches.", { exact: false })).toBeVisible();
    await search.getByRole("button", { name: "Clear sample search" }).click();
    await expect(search.locator(".ka-search-demo-results > li")).toHaveCount(3);
    await expect(search).toHaveCSS("color-scheme", "dark");
    const bounds = () => page.locator(".ka-bento, .ka-bento-card, .ka-bento-visual [data-feature-demo]").evaluateAll(elements => elements.map(element => {
      const box = element.getBoundingClientRect();
      return { x: box.x, y: box.y + scrollY, width: box.width, height: box.height };
    }));
    const initialBounds = await bounds();
    const expectStableBounds = async () => {
      const current = await bounds();
      expect(current).toHaveLength(initialBounds.length);
      for (let index = 0; index < current.length; index += 1) {
        for (const dimension of ["x", "y", "width", "height"] as const) {
          expect(Math.abs(current[index][dimension] - initialBounds[index][dimension]), `demo layout ${index} ${dimension}`).toBeLessThan(1);
        }
      }
    };

    const notes = page.locator('[data-feature-demo="notes"]');
    await notes.getByRole("button", { name: "Edit", exact: true }).click();
    await expect(notes.locator("textarea")).toHaveCount(0);
    await expect(notes.getByRole("textbox", { name: "Edit sample note" })).toHaveAttribute("contenteditable", "plaintext-only");
    await expectStableBounds();
    const longNote = "# My project\n\nKeep **useful references** here.\n\n" + "Another reference for this project.\n\n".repeat(40);
    await notes.getByRole("textbox", { name: "Edit sample note" }).fill(longNote);
    await notes.getByRole("button", { name: "Preview", exact: true }).click();
    await expect(notes.locator("strong")).toHaveText("useful references");
    await expectStableBounds();
    await notes.getByRole("button", { name: "Plain text", exact: true }).click();
    await expect(notes.locator(".kd-note-body")).toContainText("**useful references**");
    await expectStableBounds();
    await notes.getByRole("button", { name: "Markdown", exact: true }).click();
    await expect(notes.locator("strong")).toHaveText("useful references");
    await expectStableBounds();
    const noteViewport = notes.locator('.kd-note-body [data-slot="scroll-area-viewport"]');
    await expect.poll(() => noteViewport.evaluate(element => element.scrollHeight > element.clientHeight)).toBe(true);
    await noteViewport.focus();
    await page.keyboard.press("End");
    await expect.poll(() => noteViewport.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
    await expectStableBounds();

    const reading = page.locator('[data-feature-demo="reading"]');
    await expect(reading.locator(".article-content")).toContainText("A little room to think");
    await expect(reading.getByRole("button", { name: "Open PDF", exact: true })).toHaveCount(0);
    const pdf = page.locator('[data-feature-demo="pdf"]');
    await expect(pdf.locator('[data-pdf-ready="1"]')).toBeVisible();
    await expectStableBounds();
    await pdf.getByRole("button", { name: "Next page", exact: true }).click();
    await expect(pdf.getByRole("textbox", { name: "PDF page number" })).toHaveValue("2");
    await expect(pdf.locator('[data-pdf-ready="2"]')).toBeVisible();
    await pdf.getByRole("button", { name: "Previous page", exact: true }).click();
    await expect(pdf.getByRole("textbox", { name: "PDF page number" })).toHaveValue("1");
    await expectStableBounds();

    const imageTools = page.locator('[data-feature-demo="image-tools"]');
    await expect(imageTools.getByRole("img", { name: /Reading notes. Make room/ })).toBeVisible();
    await expect(imageTools.getByRole("region", { name: "Extracted text from image 1" })).toContainText("READING NOTES");
    await imageTools.getByRole("button", { name: "Copy text", exact: true }).click();
    await expect(imageTools.getByRole("status")).toContainText(/Text copied|Select and copy/);
    await expect(imageTools.getByRole("heading", { name: "Extract color palettes", exact: true })).toBeVisible();
    const textExample = (await imageTools.locator(".kd-ocr-demo").boundingBox())!;
    const paletteExample = (await imageTools.locator(".kd-palette-result").boundingBox())!;
    expect(Math.abs(textExample.width - paletteExample.width)).toBeLessThan(1);
    expect(Math.abs(textExample.height - paletteExample.height)).toBeLessThan(1);
    if (width === 1707) expect(Math.abs(textExample.y - paletteExample.y)).toBeLessThan(1);
    const inset = (await imageTools.locator(".kd-palette-inset").boundingBox())!;
    const swatches = (await imageTools.locator(".kd-swatches").boundingBox())!;
    expect(swatches.x - inset.x).toBeGreaterThanOrEqual(8);
    expect(inset.x + inset.width - swatches.x - swatches.width).toBeGreaterThanOrEqual(8);
    await expect(imageTools.getByRole("list", { name: "Keepall logo colors" })).toBeVisible();
    await expect(imageTools.getByRole("img", { name: "Keepall logo", exact: true })).toBeVisible();
    await expect(imageTools.getByRole("button", { name: "Colors", exact: true })).toHaveCount(0);
    for (const swatch of await imageTools.locator(".kd-swatches button").all()) {
      expect(await swatch.evaluate(element => Number.parseFloat(getComputedStyle(element).borderRadius))).toBeGreaterThanOrEqual(14);
    }
    await expectStableBounds();
    await imageTools.getByRole("button", { name: "Copy color #FFF4F5", exact: true }).click();
    await expect(imageTools.getByRole("status")).toContainText(/#FFF4F5/);
    await expect(imageTools.getByRole("region", { name: "Extracted text from image 1" })).toBeVisible();
    await expectStableBounds();

    const preview = page.locator('[data-feature-demo="preview"]');
    await expect(preview.locator('[data-slot="scroll-area"]')).toHaveCount(0);
    await expect(preview.getByRole("img", { name: "A quiet coastline at dusk" })).toBeVisible();
    await preview.getByRole("button", { name: "Next sample preview", exact: true }).click();
    await expect(preview.getByRole("status")).toContainText("a-little-pause.md");
    await expect(preview.locator(".library-card .library-reading-inset")).toBeVisible();
    await preview.getByRole("button", { name: "Open a-little-pause.md", exact: true }).click();
    await expect(preview.locator(".kd-preview-note")).toContainText("Leave the afternoon open.");
    await expectStableBounds();
    await preview.getByRole("button", { name: "Back to card", exact: true }).click();
    await preview.getByRole("button", { name: "Previous sample preview", exact: true }).click();
    await expect(preview.getByRole("status")).toContainText("keepall-coast.webp");
    await expect(preview.getByRole("img", { name: "A quiet coastline at dusk" })).toBeVisible();
    await preview.getByRole("button", { name: "Coastal evening", exact: true }).click();
    await expect(preview.locator(".kd-preview-open-image img")).toBeVisible();
    await expectStableBounds();
    await preview.getByRole("button", { name: "Back to card", exact: true }).click();

    await preview.getByRole("button", { name: "Next sample preview", exact: true }).click();
    await preview.getByRole("button", { name: "Next sample preview", exact: true }).click();
    await expect(preview.getByRole("status")).toHaveText("3 of 5: Project Gutenberg");
    await expect(preview.getByRole("link", { name: "Project Gutenberg", exact: true })).toHaveAttribute("href", "https://www.gutenberg.org/");
    await preview.getByRole("button", { name: "Preview Project Gutenberg", exact: true }).click();
    await expect(preview.getByRole("link", { name: "Visit website", exact: true })).toHaveAttribute("href", "https://www.gutenberg.org/");
    await preview.getByRole("button", { name: "Next sample preview", exact: true }).click();
    await expect(preview.getByRole("status")).toHaveText("4 of 5: architecture.webp");
    await expect(preview.locator(".kd-preview-open-image img")).toBeVisible();
    await preview.getByRole("button", { name: "Next sample preview", exact: true }).click();
    await expect(preview.getByRole("status")).toHaveText("5 of 5: Are.na");
    await expect(preview.getByRole("link", { name: "Visit website", exact: true })).toHaveAttribute("href", "https://www.are.na/");
    await preview.getByRole("button", { name: "Next sample preview", exact: true }).click();
    await expect(preview.getByRole("status")).toHaveText("1 of 5: keepall-coast.webp");
    await preview.getByRole("button", { name: "Previous sample preview", exact: true }).click();
    await expect(preview.getByRole("status")).toHaveText("5 of 5: Are.na");
    await expectStableBounds();

    const importing = page.locator('[data-feature-demo="import"]');
    await importing.scrollIntoViewIfNeeded();
    await expect(importing.locator(".kd-import-file")).toHaveCount(3);
    await expect(importing.getByRole("button")).toHaveCount(0);
    await expect(importing.locator(".kd-import-folder-front")).toHaveCSS("opacity", "0");
    expect(await importing.evaluate(element => element.getAnimations({ subtree: true }).length)).toBe(0);
    await expectStableBounds();

    const player = page.locator('[data-feature-demo="video"]');
    const video = player.locator('video');
    await expect(video).toHaveAttribute("src", "/marketing/demos/abstract-silk.mp4");
    await expect(video).toHaveCSS("object-fit", "cover");
    const videoCard = (await page.locator("#video").boundingBox())!;
    const videoFrame = (await video.boundingBox())!;
    const videoHeading = (await page.locator("#video .ka-bento-copy").boundingBox())!;
    const innerFrame = (await player.locator(".kd-video-player").boundingBox())!;
    expect(videoFrame.y).toBeGreaterThanOrEqual(videoHeading.y + videoHeading.height);
    expect(videoCard.width - videoFrame.width).toBeGreaterThan(40);
    expect(Math.abs(videoFrame.width - innerFrame.width)).toBeLessThan(1);
    expect(Math.abs(videoFrame.height - innerFrame.height)).toBeLessThan(1);
    expect(await video.evaluate(element => (element as HTMLVideoElement).paused)).toBe(true);
    await player.getByRole("button", { name: "Play video", exact: true }).click();
    await expect(video).not.toHaveAttribute("controls");
    await expect(player.getByRole("group", { name: "Playback controls" })).toBeVisible();
    await expect.poll(() => video.evaluate(element => (element as HTMLVideoElement).currentTime)).toBeGreaterThan(0);
    await player.getByRole("button", { name: "Pause", exact: true }).click();
    await expect.poll(() => video.evaluate(element => (element as HTMLVideoElement).paused)).toBe(true);
    await player.getByRole("button", { name: "Playback speed", exact: true }).click();
    await player.getByRole("menuitemradio", { name: "1.5x", exact: true }).click();
    await expect.poll(() => video.evaluate(element => (element as HTMLVideoElement).playbackRate)).toBe(1.5);
    await expectStableBounds();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

for (const width of [390, 1707]) {
  test(`Blog articles keep their section navigation accessible at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 825 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const slug of ["design-reference-library", "browser-bookmarks", "project-research", "searchable-screenshots", "local-first-bookmark-manager", "keepall-vs-raindrop", "keepall-vs-mymind", "keepall-vs-are-na", "keepall-vs-eagle", "keepall-vs-milanote"]) {
      await page.goto(`/blog/${slug}`);
      const sidebar = page.locator(".kb-sidebar");
      const article = page.locator(".kb-editorial-article");
      const contents = page.getByRole("navigation", { name: "In this article", exact: true });
      if (width === 390) {
        await expect(contents).toHaveCount(0);
        await page.locator(".kb-mobile-contents summary").click();
        await expect(contents).toBeVisible();
        expect((await sidebar.boundingBox())!.y).toBeLessThan((await article.boundingBox())!.y);
      } else {
        await expect(contents).toBeVisible();
        const side = (await sidebar.boundingBox())!;
        expect(side.x + side.width).toBeLessThan((await article.boundingBox())!.x);
        await page.evaluate(() => window.scrollTo(0, 600));
        expect((await sidebar.boundingBox())!.y).toBeCloseTo(112, 0);
      }
      const links = contents.locator('a[href^="#"]');
      expect(await links.count()).toBeGreaterThan(0);
      for (const hash of await links.evaluateAll(elements => elements.map(element => element.getAttribute("href")!.slice(1)))) {
        await expect(page.locator(`[id="${hash}"]`)).toHaveCount(1);
      }
      await links.last().click();
      const target = page.locator((await links.last().getAttribute("href"))!);
      const header = (await page.locator(".ka-header").boundingBox())!;
      expect((await target.boundingBox())!.y).toBeGreaterThanOrEqual(header.y + header.height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await page.goto("/blog/searchable-screenshots#palette");
    await expect(page.locator("#palette h2")).toBeInViewport();
    const header = (await page.locator(".ka-header").boundingBox())!;
    expect((await page.locator("#palette").boundingBox())!.y).toBeGreaterThanOrEqual(header.y + header.height);
  });
}

for (const width of [320, 1440]) {
  test(`Help guides keep readable procedures and working section links at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/help");
    const routes = await page.locator(".kh-guide-row").evaluateAll(links => links.map(link => link.getAttribute("href")!));
    expect(routes).toHaveLength(14);
    for (const route of routes) {
      const response = await page.goto(route);
      expect(response!.status(), route).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.locator(".kh-steps:not(:has(li))")).toHaveCount(0);
      for (const paragraph of await page.locator(".kh-article-body section > p:not(.kh-note)").all()) {
        await expect(paragraph).toHaveCSS("font-size", "16px");
        await expect(paragraph).toHaveCSS("line-height", "25.6px");
      }
      for (const step of await page.locator(".kh-steps li").all()) {
        await expect(step).toHaveCSS("font-size", "16px");
      }
      for (const id of await page.locator('.kh-sidebar a[href^="#"]').evaluateAll(links => links.map(link => link.getAttribute("href")!.slice(1)))) {
        await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route).toBe(true);
    }
  });
}

test.describe("Contact rate limit", () => {
  test.use({ expectedContactRateLimit: true });
  test("keeps the draft and displays Retry-After", async ({ page }) => {
    await page.route("**/api/contact", route => route.fulfill(route.request().method() === "GET"
      ? { json: { available: true } }
      : { status: 429, headers: { "Retry-After": "153" }, json: { retryAfter: 153 } }));
    await page.goto("/contact");
    const submit = page.getByRole("button", { name: "Send message" });
    await expect(submit).toBeEnabled();
    await page.getByLabel("Name", { exact: true }).fill("Preview tester");
    await page.getByLabel("Email", { exact: true }).fill("preview@example.com");
    await page.getByLabel("Message", { exact: true }).fill("My draft stays here.");
    await submit.click();
    await expect(page.getByRole("form", { name: "Contact Keepall" }).getByRole("alert")).toContainText("Please try again in 3 minutes");
    await expect(page.getByLabel("Message", { exact: true })).toHaveValue("My draft stays here.");
  });
});

test("Collections walkthrough starts at the folder overview and plays the folder interaction", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/about");
  await page.getByRole("button", { name: "Collections", exact: true }).click();
  const gallery = page.getByRole("region", { name: "Collections", exact: true });
  await expect(gallery.getByRole("img", { name: /All Keepall collections/ })).toBeVisible();
  await gallery.getByRole("button", { name: "Play Collections demo", exact: true }).click();
  const video = gallery.locator('video[aria-label="Collections demonstration recorded in Keepall"]');
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThan(0);
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.duration)).toBeGreaterThan(10);
  await gallery.getByRole("button", { name: "Pause Collections demo", exact: true }).click();
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.paused)).toBe(true);
});

test("Import folder animation keeps looping on hover and pauses on focus", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/about");
  const importing = page.locator('[data-feature-demo="import"]');
  await importing.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await expect(importing.getByRole("button")).toHaveCount(0);
  const folder = importing.locator(".kd-import-folder-front");
  await importing.getByRole("img", { name: /A folder opens/ }).hover();
  await expect(folder).toHaveCSS("animation-play-state", "running");
  await expect.poll(() => folder.evaluate(element => Number(getComputedStyle(element).opacity)), { timeout: 8000 }).toBeLessThan(0.1);
  await expect.poll(() => folder.evaluate(element => Number(getComputedStyle(element).opacity)), { timeout: 8000 }).toBeGreaterThan(0.9);
  await expect.poll(() => folder.evaluate(element => Number(getComputedStyle(element).opacity)), { timeout: 8000 }).toBeLessThan(0.1);
  await importing.getByRole("img", { name: /A folder opens/ }).focus();
  await expect(folder).toHaveCSS("animation-play-state", "paused");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(folder).toHaveCSS("animation-name", "none");
  for (const file of await importing.locator(".kd-import-file").all()) await expect(file).toHaveCSS("opacity", "1");
});
