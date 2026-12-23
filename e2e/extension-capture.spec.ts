import { test, expect, chromium, type Page } from "@playwright/test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { runInNewContext } from "node:vm";
import { chromeI18n, chromeI18nScript } from "../src/app/extension-test-i18n";

const port = process.env.KEEPALL_E2E_PORT ?? "3100";
const origin = `http://localhost:${port}`;
const itemUrl = new RegExp(`localhost:${port}/items/[0-9a-f-]+\\?from=%2F$`);

type ExtensionTab = { id: number; url?: string; title?: string };
declare const chrome: {
  storage: { local: { set(values: Record<string, string>): Promise<void> } };
  runtime: { id: string; getURL(path: string): string; sendMessage(message: Record<string, unknown>): Promise<Record<string, unknown>> };
  tabs: {
    query(query: { active: boolean; currentWindow: boolean }): Promise<ExtensionTab[]>;
    setZoom(tabId: number, zoomFactor: number): Promise<void>;
  };
  scripting: { executeScript(options: { target: { tabId: number }; func: () => void }): Promise<unknown> };
  action: { getTitle(details: { tabId: number }): Promise<string> };
  commands: { getAll(): Promise<Array<{ name: string; shortcut: string }>> };
  permissions: { contains(details: { origins: string[] }): Promise<boolean>; getAll(): Promise<{ origins?: string[] }>; remove(details: { origins: string[] }): Promise<boolean> };
};
declare function saveTab(tab: ExtensionTab, options?: { collectionId?: string; noteContent?: string; noteFormat?: "plain" | "markdown" }): Promise<void>;
declare function openEditor(tab: ExtensionTab): Promise<void>;
declare function saveContext(info: { menuItemId: string; mediaType?: string; srcUrl?: string; linkUrl?: string; pageUrl?: string; frameUrl?: string; selectionText?: string }, tab: ExtensionTab): Promise<void> | undefined;
declare function imageSourceUrl(pageUrl: string, linkUrl?: string): string;
declare function keepallOrigin(): Promise<string>;
declare function openKeepallLibrary(): Promise<void>;
declare function advanceNotificationClock(): void;

test("extension registers distinct page-save and toolbar-library menu actions", async () => {
  const menus: Array<{ id: string; title: string; contexts: string[] }> = [];
  const listeners = new Map<string, (...args: unknown[]) => void>();
  const event = (name: string) => ({
    addListener: (listener: (...args: unknown[]) => void) => listeners.set(name, listener),
  });
  let clears = 0;
  runInNewContext(await readFile(path.resolve("extension/worker.js"), "utf8"), {
    chrome: {
      i18n: chromeI18n(),
      storage: { local: { setAccessLevel: () => Promise.resolve() }, onChanged: event("storage") },
      alarms: { create: () => Promise.resolve(), get: async () => undefined, onAlarm: event("alarm") },
      runtime: { onInstalled: event("install"), onStartup: event("startup"), onMessageExternal: event("external"), onMessage: event("message") },
      contextMenus: {
        removeAll: (done: () => void) => { clears++; menus.length = 0; done(); },
        create: (menu: typeof menus[number]) => menus.push(menu),
        onClicked: event("menu"),
      },
      tabs: { onUpdated: event("tab"), onRemoved: event("tab-removed") },
      action: { onClicked: event("toolbar") },
      commands: { onCommand: event("command") },
    },
  });
  listeners.get("install")!();
  listeners.get("install")!();
  expect(clears).toBe(2);
  expect(menus).toEqual([expect.objectContaining({
    id: "save-to-keepall",
    title: "Save to Keepall",
    contexts: ["image", "link", "selection"],
    documentUrlPatterns: ["http://*/*", "https://*/*"],
    targetUrlPatterns: ["http://*/*", "https://*/*"],
  }), {
    id: "save-video-to-keepall",
    title: "Save video to Keepall",
    contexts: ["video"],
    documentUrlPatterns: ["http://*/*", "https://*/*"],
  }, {
    id: "save-page-with-screenshot",
    title: "Save page with screenshot",
    contexts: ["page"],
    documentUrlPatterns: ["http://*/*", "https://*/*"],
  }, { id: "open-keepall-library", title: "Open Keepall library", contexts: ["action"] },
  // Shown, with a count, only while agent changes wait for review.
  { id: "review-agent-changes", title: "Review agent changes", contexts: ["action"], visible: false }]);
});

test("toolbar library menu uses the configured origin without repurposing other tabs", async () => {
  const listeners = new Map<string, (...args: unknown[]) => void>();
  const event = (name: string) => ({ addListener: (listener: (...args: unknown[]) => void) => listeners.set(name, listener) });
  let configuredOrigin: string | undefined;
  let failQuery = false;
  let tabs: Array<{ id: number; windowId: number; url?: string }> = [];
  const calls: Array<[string, unknown, unknown?]> = [];
  const scope = { URL, setTimeout, clearTimeout, chrome: {
    i18n: chromeI18n(),
    storage: { local: { setAccessLevel: async () => {}, get: async () => ({ origin: configuredOrigin }) }, onChanged: event("storage") },
    alarms: { create: async () => {}, get: async () => undefined, onAlarm: event("alarm") },
    runtime: { onInstalled: event("install"), onStartup: event("startup"), onMessageExternal: event("external"), onMessage: event("message") },
    contextMenus: { onClicked: event("menu") }, action: { onClicked: event("toolbar"), setBadgeBackgroundColor: async () => {}, setTitle: async () => {}, setBadgeText: async (value: object) => { calls.push(["badge", value]); } }, commands: { onCommand: event("command") },
    tabs: { onUpdated: event("tab"), onRemoved: event("removed"), query: async () => { if (failQuery) throw new Error("Browser unavailable"); return tabs; },
      create: async (value: object) => { calls.push(["create", value]); },
      update: async (id: number, value: object) => { calls.push(["update", id, value]); } },
    windows: { update: async (id: number, value: object) => { calls.push(["window", id, value]); } },
  } };
  runInNewContext(await readFile(path.resolve("extension/worker.js"), "utf8"), scope);
  const openLibrary = (scope as typeof scope & { openKeepallLibrary(): Promise<void> }).openKeepallLibrary;
  listeners.get("menu")!({ menuItemId: "open-keepall-library" });
  await expect.poll(() => calls.length).toBe(1);
  expect(calls).toEqual([["create", { url: "https://www.keepall.app/" }]]);
  configuredOrigin = origin;
  tabs = [
    { id: 1, windowId: 7, url: `${origin}/items/keep-this` },
    { id: 2, windowId: 7, url: `${origin}/settings` },
    { id: 3, windowId: 8, url: `${origin}/?q=Reading#draft` },
    { id: 4, windowId: 7, url: "https://www.keepall.app/" },
    { id: 5, windowId: 7, url: `${origin}/extension-bridge` },
    { id: 6, windowId: 7, url: "chrome://extensions/" },
    { id: 7, windowId: 7 },
  ];
  calls.length = 0;
  listeners.get("menu")!({ menuItemId: "open-keepall-library" }, { id: 6, url: "chrome://extensions/" });
  await expect.poll(() => calls.length).toBe(2);
  expect(calls).toEqual([["update", 3, { active: true }], ["window", 8, { focused: true }]]);
  tabs = tabs.filter(tab => tab.id !== 3); calls.length = 0;
  await openLibrary();
  expect(calls).toEqual([["create", { url: `${origin}/` }]]);
  configuredOrigin = "https://untrusted.example"; calls.length = 0;
  await openLibrary();
  expect(calls).toEqual([["update", 4, { active: true }], ["window", 7, { focused: true }]]);
  calls.length = 0; failQuery = true;
  listeners.get("menu")!({ menuItemId: "open-keepall-library" }, { id: 9, url: "https://example.com/" });
  await expect.poll(() => calls).toEqual([["badge", { tabId: 9, text: "!" }]]);
});

test("unpacked extension opens and reuses the library root without losing its draft", async () => {
  const profile = await mkdtemp(path.join(tmpdir(), "keepall-library-menu-"));
  const extensionPath = path.resolve("extension");
  const context = await chromium.launchPersistentContext(profile, { channel: "chromium", headless: true,
    args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`] });
  try {
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
    await worker.evaluate(value => chrome.storage.local.set({ origin: value }), origin);
    const [library] = await Promise.all([context.waitForEvent("page"), worker.evaluate(() => openKeepallLibrary())]);
    await expect(library).toHaveURL(`${origin}/`);
    await library.goto(`${origin}/?q=Reading#draft`);
    await expect(library.getByRole("button", { name: "Save item", exact: true })).toBeVisible();
    await library.getByRole("button", { name: "Save item", exact: true }).click();
    const capture = library.getByRole("dialog", { name: "Save to Keepall", exact: true });
    await capture.getByRole("textbox", { name: "Link, note, or image", exact: true }).fill("Keep this draft");
    const other = await context.newPage(); await other.goto(`${origin}/settings`);
    const count = context.pages().length;
    await worker.evaluate(() => openKeepallLibrary());
    expect(context.pages()).toHaveLength(count);
    await expect(library).toHaveURL(`${origin}/?q=Reading#draft`);
    await expect(capture.getByRole("textbox", { name: "Link, note, or image", exact: true })).toHaveValue("Keep this draft");
    await expect(other).toHaveURL(`${origin}/settings`);
    expect(await worker.evaluate(async () => (await chrome.tabs.query({ active: true, currentWindow: true }))[0].url)).toBe(`${origin}/?q=Reading#draft`);
  } finally { await context.close(); await rm(profile, { recursive: true, force: true }); }
});

test("extension uses the canonical production library address", async () => {
  const profile = await mkdtemp(path.join(tmpdir(), "keepall-extension-origin-"));
  const extensionPath = path.resolve("extension");
  const context = await chromium.launchPersistentContext(profile, {
    channel: "chromium",
    headless: true,
    args: [
      `--disable-extensions-except=${extensionPath}`,
      `--load-extension=${extensionPath}`,
    ],
  });

  try {
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
    expect(await worker.evaluate(() => chrome.runtime.id)).toBe("ehloefgfecmfjbncknaoleakbnjhkpea");
    expect(await worker.evaluate(() => keepallOrigin())).toBe("https://www.keepall.app");
    const imageSources = await worker.evaluate(() => [
      imageSourceUrl("https://x.com/home", "https://x.com/designer/status/123456789/photo/2?s=20"),
      imageSourceUrl("https://x.com/designer", "/designer/status/234567890/photo/1"),
      imageSourceUrl("https://twitter.com/home", "https://twitter.com/designer/status/345678901/photo/1#image"),
      imageSourceUrl("https://x.com/designer/status/456789012/photo/3?s=20"),
      imageSourceUrl("https://x.com/home", "https://example.com/designer/status/123456789"),
      imageSourceUrl("https://x.com/home", "javascript:alert(1)"),
      imageSourceUrl("https://example.com/gallery", "https://x.com/designer/status/123456789"),
      imageSourceUrl("https://x.com/home"),
    ]);
    expect(imageSources).toEqual([
      "https://x.com/designer/status/123456789",
      "https://x.com/designer/status/234567890",
      "https://x.com/designer/status/345678901",
      "https://x.com/designer/status/456789012",
      "https://x.com/home",
      "https://x.com/home",
      "https://example.com/gallery",
      "https://x.com/home",
    ]);

    await worker.evaluate(() => chrome.storage.local.set({ origin: "https://keepall.app" }));
    expect(await worker.evaluate(() => keepallOrigin())).toBe("https://www.keepall.app");

    const options = await context.newPage();
    await options.goto(await worker.evaluate(() => chrome.runtime.getURL("options.html")));
    await expect(options.locator("#origin")).toHaveValue("https://www.keepall.app");
    await options.getByRole("tab", { name: "Image access", exact: true }).click();
    await expect(options.getByRole("region", { name: "Image saving" })).toBeVisible();
    await expect(options.getByText("Your current choice. No setup needed.", { exact: true })).toBeVisible();
    const imageGuide = options.getByRole("region", { name: "Image saving", exact: true });
    expect(await imageGuide.locator("h3, h4").allTextContents()).toEqual([
      "1. Right-click an image",
      "2. Allow access to that website",
      "Allow each website as you need it",
    ]);
    await expect(imageGuide.locator("details")).toHaveCount(0);
    const contextMenu = options.locator('img[src="image-context-menu.png"]');
    await expect(contextMenu).toBeVisible();
    expect(await contextMenu.evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    const singleWebsite = options.locator('img[src="permission-one-website.png"]');
    await expect(singleWebsite).toBeVisible();
    expect(await singleWebsite.evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await options.getByRole("tab", { name: "Image access", exact: true }).click();
    await expect(options.getByRole("button", { name: "Allow access to all websites", exact: true })).toBeEnabled();
    const warning = options.locator('img[src="permission-all-websites.png"]');
    await expect(warning).toBeVisible();
    expect(await warning.evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);

    const permissions = await worker.evaluate(() => chrome.permissions.getAll());
    expect(permissions.origins).not.toContain("https://*/*");
    expect(permissions.origins).not.toContain("http://*/*");
    expect(permissions.origins).not.toContain("*://*/*");
    await options.setViewportSize({ width: 375, height: 812 });
    expect(await options.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    await expect(options.getByRole("link", { name: "Open library" })).toHaveAttribute("href", "https://www.keepall.app/");
    await options.getByRole("tab", { name: "General", exact: true }).click();
    await options.getByText("Use a local library (for development)").click();
    await options.locator("#origin").fill("https://keepall.app");
    await options.getByRole("button", { name: "Save address" }).click();
    await expect(options.locator("#status")).toHaveText("Address saved.");
    await expect(options.locator("#origin")).toHaveValue("https://www.keepall.app");
    expect(await worker.evaluate(() => keepallOrigin())).toBe("https://www.keepall.app");
  } finally {
    await context.close();
    await rm(profile, { recursive: true, force: true });
  }
});

test("Options explains the connection, flags bad addresses, and describes the right menu item", async () => {
  const profile = await mkdtemp(path.join(tmpdir(), "keepall-options-everyday-"));
  const extensionPath = path.resolve("extension");
  const context = await chromium.launchPersistentContext(profile, {
    channel: "chromium", headless: true,
    args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
  });
  try {
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
    const options = await context.newPage();
    await options.goto(await worker.evaluate(() => chrome.runtime.getURL("options.html")));
    await expect(options.locator("#connection-status")).not.toHaveText("Not checked yet", { timeout: 5_000 });
    await options.getByText("Use a local library (for development)").click();
    await options.locator("#origin").fill("https://example.com");
    await options.getByRole("button", { name: "Save address", exact: true }).click();
    await expect(options.locator("#origin")).toHaveAttribute("aria-invalid", "true");
    await expect(options.locator("#origin")).toBeFocused();
    const alt = await options.locator('img[src="image-context-menu.png"]').getAttribute("alt");
    expect(alt).toContain("Save to Keepall.");
    expect(alt).not.toContain("Save image");
  } finally {
    await context.close();
    await rm(profile, { recursive: true, force: true });
  }
});

test("Options tabs reveal one group, preserve edits, and support keyboard navigation", async ({}, testInfo) => {
  const profile = await mkdtemp(path.join(tmpdir(), "keepall-options-tabs-"));
  const extensionPath = path.resolve("extension");
  const context = await chromium.launchPersistentContext(profile, {
    channel: "chromium", headless: true,
    args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
  });
  try {
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.goto(await worker.evaluate(() => chrome.runtime.getURL("options.html")));
    await expect(page.getByRole("tabpanel")).toHaveCount(1);
    await expect(page.getByRole("tab", { name: "General", exact: true })).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#library-destination")).toBeInViewport();
    await page.getByText("Use a local library (for development)").click();
    await page.locator("#origin").fill("http://localhost:3001");
    await page.getByRole("tab", { name: "General", exact: true }).focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("tabpanel", { name: "Saving", exact: true })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Saving", exact: true })).toBeFocused();
    await page.keyboard.press("End");
    await expect(page.getByRole("tabpanel", { name: "Image access", exact: true })).toBeVisible();
    await page.keyboard.press("Home");
    await expect(page.locator("#origin")).toHaveValue("http://localhost:3001");
    await page.keyboard.press("ArrowUp");
    await expect(page.getByRole("tab", { name: "Image access", exact: true })).toBeFocused();
    await page.reload();
    await expect(page.getByRole("tabpanel", { name: "Image access", exact: true })).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 650));
    const navigation = page.getByRole("complementary", { name: "Settings navigation" });
    expect((await navigation.boundingBox())!.y).toBe(24);
    await page.getByRole("tab", { name: "Saving", exact: true }).click();
    await expect(page.getByRole("button", { name: "Change shortcut", exact: true })).toBeInViewport();
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      await expect(page.locator("html")).toHaveAttribute("data-theme", colorScheme);
      for (const tab of ["General", "Saving", "Image access"]) {
        await page.getByRole("tab", { name: tab, exact: true }).click();
        await expect(page.getByRole("tabpanel")).toHaveCount(1);
        await page.screenshot({ path: testInfo.outputPath(`tabs-${tab.toLowerCase()}-${colorScheme}.png`) });
      }
    }
    await page.setViewportSize({ width: 375, height: 812 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const tab of ["General", "Saving", "Image access"]) {
      await page.getByRole("tab", { name: tab, exact: true }).click();
      await expect(page.getByRole("tabpanel")).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
      await expect(page.getByRole("tab", { name: tab, exact: true })).toHaveCSS("transition-duration", "0s");
    }
    await page.screenshot({ path: testInfo.outputPath("tabs-mobile.png") });
    await page.getByRole("tab", { name: "Image access", exact: true }).click();
    await page.evaluate(() => window.scrollTo(0, 650));
    await expect(page.getByRole("tab", { name: "General", exact: true })).toBeInViewport();
    await page.getByRole("tab", { name: "General", exact: true }).click();
    await expect(page.locator("#library-destination")).toBeInViewport();
    await page.goto(page.url().replace("#general", "#permissions"));
    await expect(page.getByRole("tab", { name: "Image access", exact: true })).toHaveAttribute("aria-selected", "true");
    expect(errors).toEqual([]);
  } finally {
    await context.close();
    await rm(profile, { recursive: true, force: true });
  }
});

test("Options shows the actual shortcut and refreshes after Chrome changes", async ({}, testInfo) => {
  const profile = await mkdtemp(path.join(tmpdir(), "keepall-extension-shortcut-"));
  const extensionPath = path.resolve("extension");
  const context = await chromium.launchPersistentContext(profile, {
    channel: "chromium", headless: true,
    args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
  });
  try {
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
    const options = await context.newPage();
    const errors: string[] = [];
    options.on("pageerror", (error) => errors.push(error.message));
    await options.goto(await worker.evaluate(() => chrome.runtime.getURL("options.html")));
    await options.getByRole("tab", { name: "Saving", exact: true }).click();
    const card = options.getByRole("region", { name: "Keyboard shortcut", exact: true });
    const value = card.locator("#shortcut-value");
    const getShortcut = () => worker.evaluate(async () => (await chrome.commands.getAll()).find(({ name }) => name === "open-editor")?.shortcut);
    await expect(value).toHaveText((await getShortcut())!);
    await card.scrollIntoViewIfNeeded();
    const initialHeight = (await card.boundingBox())!.height;
    const [settings] = await Promise.all([
      context.waitForEvent("page"),
      card.getByRole("button", { name: "Change shortcut", exact: true }).click(),
    ]);
    await expect(settings).toHaveURL("chrome://extensions/shortcuts");
    const shortcutInput = settings.getByRole("textbox", { name: "Shortcut Open Keepall capture on this page for Keepall Capture", exact: true });
    await settings.getByRole("button", { name: "Edit shortcut Open Keepall capture on this page for Keepall Capture", exact: true }).click();
    await shortcutInput.press("Control+Shift+Y");
    await expect.poll(getShortcut).toBe("Ctrl+Shift+Y");
    await options.bringToFront();
    await expect(value).toHaveText("Ctrl+Shift+Y");
    await options.emulateMedia({ colorScheme: "light" });
    await card.screenshot({ path: testInfo.outputPath("shortcut-assigned-light.png") });

    await settings.bringToFront();
    await settings.getByRole("button", { name: "Clear", exact: true }).last().click();
    await expect.poll(getShortcut).toBe("");
    await options.bringToFront();
    await expect(card.locator("#shortcut-state").getByText("No shortcut set", { exact: true })).toBeVisible();
    await expect(value).toBeHidden();
    expect((await card.boundingBox())!.height).toBe(initialHeight);
    await options.setViewportSize({ width: 375, height: 812 });
    await options.emulateMedia({ colorScheme: "dark" });
    await card.screenshot({ path: testInfo.outputPath("shortcut-unassigned-dark.png") });
    expect(await options.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);

    await options.evaluate(() => {
      chrome.commands.getAll = async () => { throw new Error("Test API failure"); };
      window.dispatchEvent(new Event("focus"));
    });
    await expect(card.locator("#shortcut-state").getByText("Could not check your shortcut", { exact: true })).toBeVisible();
    await expect(card.locator("#shortcut-state").getByText("No shortcut set", { exact: true })).toBeHidden();
    await options.reload();
    await expect(card.locator("#shortcut-state").getByText("No shortcut set", { exact: true })).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await context.close();
    await rm(profile, { recursive: true, force: true });
  }
});

test("Chrome access management preserves library recovery and saving", async () => {
  test.setTimeout(60_000);
  const profile = await mkdtemp(path.join(tmpdir(), "keepall-extension-revoke-"));
  const extensionPath = path.resolve("extension");
  const launch = () => chromium.launchPersistentContext(profile, {
    channel: "chromium",
    headless: true,
    args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
  });
  let context = await launch();
  const initialWorker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
  const extensionId = await initialWorker.evaluate(() => chrome.runtime.id);
  await context.close();
  // Seed prior approval because headless Chrome cannot accept a native prompt.
  // All permission operations below still use Chrome's real API.
  const preferencesPath = path.join(profile, "Default", "Preferences");
  const preferences = JSON.parse(await readFile(preferencesPath, "utf8"));
  const extension = preferences.extensions.settings[extensionId];
  const approvedHosts = ["*://*/*"];
  extension.active_permissions.explicit_host = approvedHosts;
  extension.granted_permissions.explicit_host = approvedHosts;
  extension.runtime_granted_permissions = { api: [], explicit_host: approvedHosts, manifest_permissions: [], scriptable_host: [] };
  await writeFile(preferencesPath, JSON.stringify(preferences));
  context = await launch();
  try {
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
    await worker.evaluate((origin) => chrome.storage.local.set({ origin }), origin);
    const library = await context.newPage();
    await library.goto(`${origin}/`);
    const options = await context.newPage();
    await options.goto(await worker.evaluate(() => chrome.runtime.getURL("options.html")));
    await options.getByRole("tab", { name: "Image access", exact: true }).click();
    await expect(options.locator("#image-access-remove")).toHaveCount(0);
    await expect(options.getByRole("button", { name: "Access to all websites enabled" })).toBeDisabled();
    const [management] = await Promise.all([
      context.waitForEvent("page"),
      options.getByRole("button", { name: "Manage access in Chrome" }).click(),
    ]);
    await expect.poll(() => management.url()).toBe(`chrome://extensions/?id=${extensionId}`);
    await management.close();
    const source = await context.newPage();
    await source.goto(`${origin}/help`);
    const save = (url: string) => worker.evaluate(async (linkUrl) => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await saveContext({ menuItemId: "save-to-keepall", linkUrl }, tab);
      return chrome.action.getTitle({ tabId: tab.id });
    }, url);
    expect(await save("https://example.com/after-revoke")).toBe("Link saved to Keepall");
    await expect(library.locator(".library-card")).toHaveCount(1);
    const sourceTab = await worker.evaluate(async () => (await chrome.tabs.query({ active: true, currentWindow: true }))[0]);
    await worker.evaluate(() => chrome.permissions.remove({ origins: ["*://*/*"] }));
    await worker.evaluate((tab) => {
      void saveContext({ menuItemId: "save-to-keepall", linkUrl: "https://example.com/missing-connection" }, tab);
    }, sourceTab);
    await expect.poll(() => worker.evaluate((tabId) => chrome.action.getTitle({ tabId }), sourceTab.id)).toContain("lost access to your library");
    await expect(library.locator(".library-card")).toHaveCount(1);
    await options.reload();
    await options.getByRole("tab", { name: "General", exact: true }).click();
    await expect(options.getByRole("button", { name: "Restore library access" })).toBeVisible();
    await options.locator("#connection-check").click();
    await expect(options.locator("#connection-status")).toContainText("Library access is missing");
    await options.getByRole("button", { name: "Restore library access" }).click();
    await expect(options.getByRole("button", { name: "Restore library access" })).toBeHidden();
    await source.bringToFront();
    expect(await save("https://example.com/after-reconnect")).toBe("Link saved to Keepall");
    await expect(library.locator(".library-card")).toHaveCount(2);
    const imageMessage = await worker.evaluate(async (origin) => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await saveContext({ menuItemId: "save-to-keepall", mediaType: "image", srcUrl: `${origin}/icons/icon-192.png` }, tab);
      return chrome.action.getTitle({ tabId: tab.id });
    }, origin);
    expect(imageMessage).toBe("Image saved to Keepall");
    await expect(library.locator(".library-card")).toHaveCount(3);
    expect(await worker.evaluate(() => chrome.permissions.contains({ origins: ["*://*/*"] }))).toBe(false);
    await options.getByRole("tab", { name: "Image access", exact: true }).click();
    await expect(options.getByRole("button", { name: "Allow access to all websites", exact: true })).toBeEnabled();

  } finally {
    await context.close();
    await rm(profile, { recursive: true, force: true });
  }
});

test("connection checks, selected text, and appearance work together", async ({}, testInfo) => {
  test.setTimeout(70_000);
  const profile = await mkdtemp(path.join(tmpdir(), "keepall-extension-settings-"));
  const extensionPath = path.resolve("extension");
  const context = await chromium.launchPersistentContext(profile, {
    channel: "chromium", headless: true,
    args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
  });
  try {
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
    await worker.evaluate((origin) => chrome.storage.local.set({ origin }), origin);
    const options = await context.newPage();
    await options.goto(await worker.evaluate(() => chrome.runtime.getURL("options.html")));
    await expect(options.locator("#library-destination")).toContainText(`localhost:${port}`);
    await options.locator("#connection-check").click();
    await expect(options.locator("#connection-status")).toHaveText("Connected to your library.");
    const library = await context.newPage();
    await library.goto(`${origin}/`);
    await expect(library.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
    const source = await context.newPage();
    await source.goto(`${origin}/help`);
    await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => {
        const attach = Element.prototype.attachShadow;
        Element.prototype.attachShadow = function (options) { return attach.call(this, { ...options, mode: "open" }); };
      } });
    });
    const saveText = (text: string) => worker.evaluate(async ({ selectionText, origin }) => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await saveContext({ menuItemId: "save-to-keepall", selectionText, pageUrl: `${origin}/help` }, tab);
    }, { selectionText: text, origin });
    const toast = source.locator("iframe[data-keepall-toast-frame]").contentFrame().locator(".toast");
    await saveText("A useful passage");
    await expect(toast).toContainText("Text saved to Keepall");
    await expect(toast.getByRole("button", { name: "Undo", exact: true })).toBeVisible();
    await expect(toast.locator(".toast-mark svg")).toHaveCount(1);
    await expect(toast.locator(".toast-mark")).toHaveText("");
    await saveText("A useful passage");
    await expect(toast).toContainText("This text was already saved");
    await saveText("Another useful passage");
    await expect(toast).toContainText("Text added to your saved link");
    const items = await library.evaluate(() => new Promise<Array<{ url: string; noteContent: string }>>((resolve, reject) => {
      const request = indexedDB.open("keepall");
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const read = db.transaction("items").objectStore("items").getAll();
        read.onsuccess = () => { db.close(); resolve(read.result); };
        read.onerror = () => reject(read.error);
      };
    }));
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ url: `${origin}/help`, noteContent: "A useful passage\n\nAnother useful passage" });

    const appearance = options.getByRole("region", { name: "Appearance", exact: true });
    await options.bringToFront();
    await options.getByRole("tab", { name: "General", exact: true }).click();
    await appearance.getByRole("radio", { name: "Dark", exact: true }).check();
    await expect(options.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(source.locator("#keepall-capture-ui")).toHaveAttribute("data-theme", "dark");
    await options.emulateMedia({ colorScheme: "light" });
    await expect(options.locator("html")).toHaveAttribute("data-theme", "dark");
    await appearance.screenshot({ path: testInfo.outputPath("appearance-dark.png") });
    await options.reload();
    await expect(appearance.getByRole("radio", { name: "Dark", exact: true })).toBeChecked();
    await appearance.getByRole("radio", { name: "Light", exact: true }).check();
    await expect(source.locator("#keepall-capture-ui")).toHaveAttribute("data-theme", "light");
    await appearance.getByRole("radio", { name: "System", exact: true }).check();
    await options.emulateMedia({ colorScheme: "dark" });
    await expect(options.locator("html")).toHaveAttribute("data-theme", "dark");
    await source.emulateMedia({ colorScheme: "dark" });
    await expect(source.locator("#keepall-capture-ui")).toHaveAttribute("data-theme", "dark");
    await source.emulateMedia({ colorScheme: "light" });
    await expect(source.locator("#keepall-capture-ui")).toHaveAttribute("data-theme", "light");
    await options.getByRole("tab", { name: "General", exact: true }).click();
    await options.locator("#connection-check").click();
    await expect(options.locator("#connection-status")).toHaveText("Connected to your library.");
    await options.setViewportSize({ width: 375, height: 812 });
    await options.getByRole("region", { name: "Library address", exact: true }).screenshot({ path: testInfo.outputPath("connection-narrow.png") });
    expect(await options.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);

    await options.locator("#origin").fill("http://localhost:65534");
    await options.getByRole("button", { name: "Save address", exact: true }).click();
    await expect(options.locator("#connection-status")).toHaveText("Not checked yet");
    await options.locator("#connection-check").click();
    await expect(options.locator("#connection-status")).toContainText("Could not reach your local library", { timeout: 20_000 });
    await expect(options.getByRole("button", { name: "Try again", exact: true })).toBeEnabled();
    await options.locator("#origin").fill(origin);
    await options.getByRole("button", { name: "Save address", exact: true }).click();
    await options.locator("#connection-check").click();
    await expect(options.locator("#connection-status")).toHaveText("Connected to your library.");
  } finally {
    await context.close();
    await rm(profile, { recursive: true, force: true });
  }
});

test("extension saves and edits links through the hidden Keepall bridge", { tag: "@smoke" }, async ({}, testInfo) => {
  test.setTimeout(60_000);
  const profile = await mkdtemp(path.join(tmpdir(), "keepall-extension-"));
  const extensionPath = path.resolve("extension");
  const context = await chromium.launchPersistentContext(profile, {
    channel: "chromium",
    headless: true,
    args: [
      `--disable-extensions-except=${extensionPath}`,
      `--load-extension=${extensionPath}`,
    ],
  });

  try {
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
    await worker.evaluate((origin) => chrome.storage.local.set({ origin }), origin);
    expect(await worker.evaluate(() => chrome.commands.getAll())).toContainEqual(
      expect.objectContaining({ name: "open-editor", shortcut: "Alt+K" }),
    );
    expect(await worker.evaluate(() => chrome.commands.getAll())).toContainEqual(
      expect.objectContaining({ name: "focus-notification", shortcut: "Alt+Shift+K" }),
    );

    const options = await context.newPage();
    await options.goto(await worker.evaluate(() => chrome.runtime.getURL("options.html")));
    await expect(options.getByRole("heading", { name: "Capture settings" })).toBeVisible();
    await expect(options.getByRole("region", { name: "Library address" })).toBeVisible();
    await options.locator("#origin").fill(origin);
    await options.getByRole("button", { name: "Save address" }).click();
    await expect(options.locator("#status")).toHaveText("Address saved.");
    await expect(options.getByRole("link", { name: "Open library" })).toHaveAttribute("href", `${origin}/`);
    await options.close();

    const openLibrary = await context.newPage();
    await openLibrary.goto(`${origin}/`);
    await expect(openLibrary.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();

    const source = await context.newPage();
    await source.route(`${origin}/test-article`, (route) => route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Example article</title><h1>Article outside Keepall</h1>",
    }));
    await source.goto(`${origin}/test-article`);
    await source.setViewportSize({ width: 320, height: 640 });
    await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => {
        const attach = Element.prototype.attachShadow;
        Element.prototype.attachShadow = function (this: Element, options: ShadowRootInit) {
          return attach.call(this, { ...options, mode: "open" });
        };
      } });
    });

    const first = await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await saveTab(tab);
      return chrome.action.getTitle({ tabId: tab.id });
    });
    expect(first).toBe("Link saved to Keepall");
    await expect(source.locator("iframe[data-keepall-toast-frame]").contentFrame().locator(".toast.is-visible")).toContainText("Link saved to Keepall");
    await expect(openLibrary.getByText("Example article", { exact: true })).toBeVisible();
    await expect(source.locator("iframe[data-keepall-toast-frame]").contentFrame().locator(".toast")).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
    await expect(source.locator("iframe[data-keepall-toast-frame]").contentFrame().locator(".toast-card")).toHaveCSS("border-radius", "32px");
    // The frame carries its own styles; a toolbar save has no app stylesheet to fall back on.
    expect(await source.locator("iframe[data-keepall-toast-frame]").contentFrame().locator(".toast-card").evaluate((card) => getComputedStyle(card).backgroundColor)).not.toMatch(/^rgba\(0, 0, 0, 0\)$|^transparent$/);
    const toastBounds = await source.locator("iframe[data-keepall-toast-frame]").contentFrame().locator(".toast").boundingBox();
    expect(toastBounds).not.toBeNull();
    expect(toastBounds!.x).toBeGreaterThanOrEqual(0);
    expect(toastBounds!.x + toastBounds!.width).toBeLessThanOrEqual(320);
    await source.emulateMedia({ colorScheme: "dark" });
    expect(await source.locator("#keepall-capture-ui").count()).toBe(1);
    expect(context.pages().some((page) => page.url().includes("/extension-bridge"))).toBe(false);

    const second = await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await saveTab(tab);
      return chrome.action.getTitle({ tabId: tab.id });
    });
    expect(second).toBe("This link was already saved");
    await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await saveTab(tab, { noteContent: "First note" });
    });
    const conflict = await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await saveTab(tab, { noteContent: "Different note" });
      return chrome.action.getTitle({ tabId: tab.id });
    });
    expect(conflict).toContain("already has a personal note");
    await expect(source.locator("iframe[data-keepall-toast-frame]").contentFrame().locator(".toast.is-visible")).toContainText("already has a personal note");
    await expect(source.locator("iframe[data-keepall-toast-frame]").contentFrame().locator(".toast")).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
    await source.close();

    const organizationSetup = await context.newPage();
    await organizationSetup.goto(`${origin}/`);
    await organizationSetup.evaluate(async () => {
      const database = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("keepall");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      await new Promise<void>((resolve, reject) => {
        const tx = database.transaction(["collections", "tags"], "readwrite");
        tx.objectStore("collections").put({ id: "collection-reading", name: "Reading", createdAt: Date.now(), pinnedItemIds: [] });
        tx.objectStore("tags").put({ id: "tag-design", name: "Design", createdAt: Date.now() });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      database.close();
    });
    await organizationSetup.close();

    const movedPage = await context.newPage();
    await movedPage.route(`${origin}/test-article`, (route) => route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Example article</title><h1>Article outside Keepall</h1>",
    }));
    await movedPage.goto(`${origin}/test-article`);
    const moved = await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await saveTab(tab, { collectionId: "collection-reading" });
      return chrome.action.getTitle({ tabId: tab.id });
    });
    expect(moved).toBe("Moved to Reading");
    await movedPage.close();

    const editorPage = await context.newPage();
    await editorPage.route("http://localhost:3200/note-article", (route) => route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Note article</title><h1>Another page</h1>",
    }));
    await editorPage.goto("http://localhost:3200/note-article");
    await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => {
        const attach = Element.prototype.attachShadow;
        Element.prototype.attachShadow = function (this: Element, options: ShadowRootInit) {
          return attach.call(this, { ...options, mode: "open" });
        };
      } });
      await openEditor(tab);
    });
    const editorHost = editorPage.locator("#keepall-capture-ui");
    const editor = editorHost.frameLocator("iframe");
    await expect(editorHost).toBeAttached();
    await editor.getByRole("textbox", { name: "Title" }).fill("Chosen title");
    await editor.getByRole("textbox", { name: "Your note (optional)" }).fill("# Read for layout ideas");
    await editor.getByRole("button", { name: "Markdown", exact: true }).click();
    await editor.getByRole("button", { name: "Reading", exact: true }).click();
    await editor.getByRole("button", { name: "Design", exact: true }).click();
    await editor.getByRole("button", { name: "Close drawer" }).click();
    await expect(editorHost.locator("dialog")).toHaveCount(0);
    await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await openEditor(tab);
    });
    await expect(editor.getByText("Draft restored", { exact: true })).toBeVisible();
    await expect(editor.getByRole("textbox", { name: "Title" })).toHaveValue("Chosen title");
    await expect(editor.getByRole("textbox", { name: "Your note (optional)" })).toHaveValue("# Read for layout ideas");
    await expect(editor.getByRole("button", { name: "Markdown", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(editor.getByRole("button", { name: "Reading", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(editor.getByRole("button", { name: "Remove tag Design" })).toBeVisible();
    await editor.getByRole("button", { name: "Save", exact: true }).click();
    await expect.poll(() => worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      return chrome.action.getTitle({ tabId: tab.id });
    })).toBe("Saved to Keepall");
    const complete = editor.locator(".save-complete");
    await expect(complete.getByRole("button", { name: "Open in Keepall", exact: true })).toBeFocused();
    await editorPage.screenshot({ path: testInfo.outputPath("drawer-saved.png"), animations: "disabled" });
    const pageCount = context.pages().length;
    await complete.getByRole("button", { name: "Open in Keepall", exact: true }).click();
    await expect(openLibrary).toHaveURL(itemUrl);
    await expect(openLibrary.getByRole("heading", { name: "Chosen title", level: 1 })).toBeVisible();
    expect(context.pages()).toHaveLength(pageCount);
    await expect(editorHost.locator("dialog")).toHaveCount(0);
    await editorPage.bringToFront();
    await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await openEditor(tab);
    });
    await expect(editor.getByRole("heading", { name: "Edit saved link" })).toBeVisible();
    await expect(editor.getByText("Draft restored", { exact: true })).toHaveCount(0);
    await expect(editor.getByRole("textbox", { name: "Title" })).toHaveValue("Chosen title");
    await expect(editor.getByRole("textbox", { name: "Your note (optional)" })).toHaveValue("# Read for layout ideas");
    await expect(editor.getByRole("button", { name: "Markdown", exact: true })).toHaveAttribute("aria-pressed", "true");
    await editorPage.setViewportSize({ width: 320, height: 640 });
    await editor.locator("dialog").evaluate(async (dialog) => {
      await Promise.all(dialog.getAnimations().map((animation) => animation.finished));
    });
    await editorPage.emulateMedia({ colorScheme: "light" });
    await expect(editor.getByRole("button", { name: "Save changes" })).toBeVisible();
    const drawer = editor.locator("dialog");
    const drawerBounds = await drawer.boundingBox();
    expect(drawerBounds).not.toBeNull();
    expect(drawerBounds!.x).toBeGreaterThanOrEqual(0);
    expect(drawerBounds!.x + drawerBounds!.width).toBeLessThanOrEqual(320);
    const lightBackground = await drawer.evaluate((node) => getComputedStyle(node).backgroundColor);
    await editorPage.emulateMedia({ colorScheme: "dark" });
    await expect(drawer).not.toHaveCSS("background-color", lightBackground);
    await editorPage.setViewportSize({ width: 640, height: 720 });
    await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await chrome.tabs.setZoom(tab.id, 2);
    });
    await expect(editor.getByRole("button", { name: "Save changes" })).toBeVisible();
    const fields = editor.locator(".fields");
    expect(await fields.evaluate((node) => node.scrollHeight > node.clientHeight)).toBe(true);
    await fields.evaluate((node) => { node.scrollTop = node.scrollHeight; });
    await editor.getByRole("button", { name: "Browse all tags" }).scrollIntoViewIfNeeded();
    await expect(editor.getByRole("button", { name: "Browse all tags" })).toBeInViewport();
    await fields.evaluate((node) => { node.scrollTop = 0; });
    await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await chrome.tabs.setZoom(tab.id, 1);
    });
    await editorPage.setViewportSize({ width: 1280, height: 720 });
    await editorPage.emulateMedia({ colorScheme: "light" });
    await editor.getByRole("textbox", { name: "Title" }).fill("Revised title");
    await editor.getByRole("textbox", { name: "Your note (optional)" }).fill("# Revised note");
    await editor.getByRole("button", { name: "Save changes" }).click();
    await expect.poll(() => worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      return chrome.action.getTitle({ tabId: tab.id });
    })).toBe("Your changes were saved");
    for (const [noteFormat, expectedTitle] of [["plain", "Your changes were saved"], ["markdown", "Your changes were saved"]] as const) {
      const feedback = await worker.evaluate(async ({ noteFormat }) => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        await saveTab(tab, { noteContent: "# Revised note", noteFormat });
        return chrome.action.getTitle({ tabId: tab.id });
      }, { noteFormat });
      expect(feedback).toBe(expectedTitle);
    }
    await editorPage.close();

    const newNamesPage = await context.newPage();
    await newNamesPage.route("http://localhost:3200/new-name-article", (route) => route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>New names article</title><h1>New names</h1>",
    }));
    await newNamesPage.goto("http://localhost:3200/new-name-article");
    await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => {
        const attach = Element.prototype.attachShadow;
        Element.prototype.attachShadow = function (this: Element, options: ShadowRootInit) {
          return attach.call(this, { ...options, mode: "open" });
        };
      } });
      await openEditor(tab);
    });
    const newNamesEditor = newNamesPage.locator("#keepall-capture-ui").frameLocator("iframe");
    await newNamesEditor.getByRole("textbox", { name: "Title" }).fill("New names article");
    await newNamesEditor.getByRole("textbox", { name: "Filter or new collection" }).fill("New collection");
    await newNamesEditor.getByRole("button", { name: "Create collection “New collection”", exact: true }).click();
    await newNamesEditor.getByRole("textbox", { name: "Filter or create tag" }).fill("New tag");
    await newNamesEditor.getByRole("button", { name: "Create tag “New tag”", exact: true }).click();
    await newNamesEditor.getByRole("button", { name: "Save", exact: true }).click();
    await expect.poll(() => worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      return chrome.action.getTitle({ tabId: tab.id });
    })).toBe("Saved to Keepall");
    await newNamesPage.close();

    const library = await context.newPage();
    await library.goto(`${origin}/`);
    const items = await library.evaluate(() => new Promise<Array<Record<string, unknown>>>((resolve, reject) => {
      const request = indexedDB.open("keepall");
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const read = request.result.transaction("items", "readonly").objectStore("items").getAll();
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      };
    }));
    expect(items).toHaveLength(3);
    expect(items).toContainEqual(expect.objectContaining({
      url: "http://localhost:3200/note-article",
      title: "Revised title",
      noteContent: "# Revised note",
      noteFormat: "markdown",
      collectionIds: ["collection-reading"],
      tagIds: ["tag-design"],
    }));
    const markdownLink = items.find((item) => item.url === "http://localhost:3200/note-article");
    expect(typeof markdownLink?.id).toBe("string");
    await library.goto(`${origin}/items/${markdownLink?.id}`);
    await expect(library.getByRole("heading", { name: "Revised note", level: 2 })).toBeVisible();

    const namedOrganization = await library.evaluate(() => new Promise<{
      collections: Array<{ id: string; name: string }>;
      tags: Array<{ id: string; name: string }>;
    }>((resolve, reject) => {
      const request = indexedDB.open("keepall");
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const tx = request.result.transaction(["collections", "tags"], "readonly");
        const collectionRequest = tx.objectStore("collections").getAll();
        const tagRequest = tx.objectStore("tags").getAll();
        tx.oncomplete = () => resolve({ collections: collectionRequest.result, tags: tagRequest.result });
        tx.onerror = () => reject(tx.error);
      };
    }));
    const newCollection = namedOrganization.collections.find((entry) => entry.name === "New collection");
    const newTag = namedOrganization.tags.find((entry) => entry.name === "New tag");
    expect(newCollection).toBeDefined();
    expect(newTag).toBeDefined();
    expect(items).toContainEqual(expect.objectContaining({
      url: "http://localhost:3200/new-name-article",
      collectionIds: [newCollection?.id],
      tagIds: [newTag?.id],
    }));
  } finally {
    await context.close();
    await rm(profile, { recursive: true, force: true });
  }
});


test("save notifications open the item and undo only new captures", { tag: "@smoke" }, async ({}, testInfo) => {
  test.setTimeout(90_000);
  const profile = await mkdtemp(path.join(tmpdir(), "keepall-extension-actions-"));
  const extensionPath = path.resolve("extension");
  const context = await chromium.launchPersistentContext(profile, {
    channel: "chromium", headless: true,
    args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
  });
  try {
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
    await worker.evaluate((origin) => chrome.storage.local.set({ origin }), origin);
    const library = await context.newPage();
    await library.goto(`${origin}/`);
    await expect(library.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
    const source = await context.newPage();
    await source.route(`${origin}/action-article`, (route) => route.fulfill({
      contentType: "text/html", body: "<!doctype html><title>Action article</title><h1>Article</h1>",
    }));
    await source.goto(`${origin}/action-article`);
    await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => {
        const attach = Element.prototype.attachShadow;
        Element.prototype.attachShadow = function (options) { return attach.call(this, { ...options, mode: "open" }); };
      } });
    });
    const save = () => worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await saveTab(tab);
    });
    const toast = source.locator("iframe[data-keepall-toast-frame]").contentFrame().locator(".toast");
    await save();
    await expect(toast.getByRole("button", { name: "Undo", exact: true })).toBeVisible();
    await expect(library.getByText("Action article", { exact: true })).toBeVisible();
    for (const colorScheme of ["light", "dark"] as const) {
      await source.emulateMedia({ colorScheme });
      await source.setViewportSize({ width: 320, height: 640 });
      await expect(toast).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
      await expect(toast.getByRole("button", { name: "Open in Keepall" })).toBeInViewport();
      const bounds = await toast.boundingBox();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320);
      const card = await toast.locator(".toast-card").boundingBox();
      const actions = await toast.getByRole("group", { name: "Save actions" }).boundingBox();
      expect(actions!.y).toBeGreaterThan(card!.y + card!.height);
      await expect(toast.locator(".toast-card .toast-action")).toHaveCount(0);
      await expect(toast.locator(".toast-action svg")).toHaveCount(4);
      await expect(toast.getByRole("button", { name: "Add screenshot" })).toBeInViewport();
      await source.screenshot({ path: testInfo.outputPath(`save-actions-${colorScheme}.png`) });
    }
    await toast.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(toast).toContainText("Save undone");
    await expect(library.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();

    await save();
    await save();
    await expect(toast).toContainText("This link was already saved");
    await expect(toast.getByRole("button", { name: "Undo", exact: true })).toHaveCount(0);
    await library.evaluate(() => new Promise<void>((resolve, reject) => {
      const request = indexedDB.open("keepall");
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction(["collections", "tags"], "readwrite");
        for (const [id, name] of [["reading", "Reading"], ["inspiration", "Inspiration"]]) {
          tx.objectStore("collections").put({ id, name, createdAt: Date.now(), pinnedItemIds: [] });
        }
        for (let index = 1; index <= 16; index++) {
          tx.objectStore("collections").put({ id: `archive-${index}`, name: `Archive ${index}`, createdAt: Date.now(), pinnedItemIds: [] });
        }
        tx.objectStore("tags").put({ id: "reference", name: "Reference", createdAt: Date.now() });
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => reject(tx.error);
      };
      request.onerror = () => reject(request.error);
    }));
    await toast.getByRole("button", { name: "Organize", exact: true }).click();
    const picker = toast.getByRole("dialog", { name: "Organize item" });
    await expect(picker.getByRole("button", { name: "Unsorted", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(picker.getByRole("searchbox")).toBeFocused();
    await source.clock.install();
    await source.clock.fastForward(35_000);
    await source.evaluate(() => history.pushState({}, "", "/action-article?view=related"));
    await picker.getByRole("button", { name: "Tags", exact: true }).click();
    await picker.getByRole("button", { name: "Reference", exact: true }).click();
    await expect.poll(async () => ({
      selected: await picker.getByRole("button", { name: "Reference", exact: true }).getAttribute("aria-pressed"),
      error: (await picker.getByRole("alert").allTextContents())[0] ?? null,
    })).toEqual({ selected: "true", error: null });
    await picker.getByRole("button", { name: "Reference", exact: true }).click();
    await expect(picker.getByRole("button", { name: "Reference", exact: true })).toHaveAttribute("aria-pressed", "false");
    await source.evaluate(() => history.replaceState({}, "", "/action-article"));
    await picker.getByRole("button", { name: "Collection", exact: true }).click();
    await picker.getByRole("searchbox").fill("missing collection");
    await expect(picker.getByRole("button", { name: "Create “missing collection”" })).toBeVisible();
    await picker.getByRole("searchbox").fill("");
    for (const colorScheme of ["light", "dark"] as const) {
      await source.emulateMedia({ colorScheme });
      await source.screenshot({ path: testInfo.outputPath(`organize-${colorScheme}.png`), animations: "disabled" });
      const bounds = await picker.boundingBox();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320);
    }
    await picker.getByRole("searchbox").press("Escape");
    await expect(picker).toHaveCount(0);
    await expect(toast.getByRole("button", { name: "Organize", exact: true })).toBeFocused();
    await toast.getByRole("button", { name: "Organize", exact: true }).click();
    await picker.getByRole("searchbox").fill("read");
    await expect(picker.getByRole("button", { name: /Create/ })).toHaveCount(0);
    await picker.getByRole("button", { name: "Reading", exact: true }).click();
    await expect(picker).toBeVisible();
    await expect(toast).toContainText("Moved to Reading");
    await expect(picker.getByRole("button", { name: "Reading", exact: true })).toBeFocused();
    await picker.getByRole("searchbox").fill("");
    await expect(picker.getByRole("button", { name: "Reading", exact: true })).toHaveAttribute("aria-pressed", "true");
    await picker.getByRole("button", { name: "Unsorted", exact: true }).click();
    await expect(toast).toContainText("Moved to Unsorted");
    await expect(picker.getByRole("button", { name: "Unsorted", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(picker).toHaveCSS("transform", "none");
    const panelBefore = (await picker.boundingBox())!;
    const inputBefore = (await picker.getByRole("searchbox").boundingBox())!;
    expect(await picker.locator(".toast-collections-list").evaluate((list) => list.scrollHeight > list.clientHeight)).toBe(true);
    await picker.getByRole("searchbox").fill("  Side   projects ");
    await expect(picker.getByRole("button", { name: "Create “Side projects”" })).toBeVisible();
    for (const colorScheme of ["light", "dark"] as const) {
      await source.emulateMedia({ colorScheme });
      await source.screenshot({ path: testInfo.outputPath(`organize-create-${colorScheme}.png`), animations: "disabled" });
    }
    const panelAfter = (await picker.boundingBox())!;
    expect(panelAfter).toEqual(panelBefore);
    expect(await picker.getByRole("searchbox").boundingBox()).toEqual(inputBefore);
    for (const control of [picker.getByRole("group", { name: "Organization type" }), picker.getByRole("button", { name: "Create “Side projects”" })]) {
      const bounds = (await control.boundingBox())!;
      expect(bounds.x).toBe(inputBefore.x);
      expect(bounds.width).toBe(inputBefore.width);
    }
    await picker.getByRole("searchbox").press("Enter");
    await expect(picker).toBeVisible();
    await expect(toast).toContainText("Moved to Side projects");
    await expect(picker.getByRole("button", { name: "Side projects", exact: true })).toBeFocused();
    await picker.getByRole("searchbox").fill("read");
    await picker.getByRole("button", { name: "Reading", exact: true }).click();
    await expect(picker.getByRole("button", { name: "Reading", exact: true })).toHaveAttribute("aria-pressed", "true");
    await picker.getByRole("searchbox").fill("Side");
    await expect(picker.getByRole("button", { name: /Create/ })).toHaveCount(0);
    await picker.getByRole("button", { name: "Side projects", exact: true }).click();
    await expect(picker.getByRole("button", { name: "Side projects", exact: true })).toHaveAttribute("aria-pressed", "true");
    await source.clock.fastForward(35_000);
    await expect(picker).toBeVisible();
    await picker.getByRole("searchbox").fill(" SIDE PROJECTS ");
    await expect(picker.getByRole("button", { name: /Create/ })).toHaveCount(0);
    await expect(picker.getByRole("button", { name: "Side projects", exact: true })).toHaveAttribute("aria-pressed", "true");
    await picker.getByRole("button", { name: "Tags", exact: true }).click();
    const tagSearch = picker.getByRole("searchbox", { name: "Find a tag" });
    await tagSearch.fill("reference");
    await expect(picker.getByRole("button", { name: /Create/ })).toHaveCount(0);
    await picker.getByRole("button", { name: "Reference", exact: true }).click();
    await expect(picker.getByRole("button", { name: "Reference", exact: true })).toHaveAttribute("aria-pressed", "true");
    await tagSearch.fill("  Planning ");
    await picker.getByRole("button", { name: "Create “Planning”" }).click();
    await expect(picker.getByRole("button", { name: "Planning", exact: true })).toHaveAttribute("aria-pressed", "true");
    await source.screenshot({ path: testInfo.outputPath("organize-tags.png"), animations: "disabled" });
    await tagSearch.fill("Reference");
    await picker.getByRole("button", { name: "Reference", exact: true }).click();
    await expect(picker.getByRole("button", { name: "Reference", exact: true })).toHaveAttribute("aria-pressed", "false");
    await tagSearch.fill("PLANNING");
    await expect(picker.getByRole("button", { name: /Create/ })).toHaveCount(0);
    await expect(picker.getByRole("button", { name: "Planning", exact: true })).toHaveAttribute("aria-pressed", "true");
    await picker.getByRole("button", { name: "Close organizer" }).click();
    await toast.getByRole("button", { name: "Organize", exact: true }).click();
    await expect(picker.getByRole("button", { name: "Side projects", exact: true })).toHaveAttribute("aria-pressed", "true");
    await picker.getByRole("button", { name: "Tags", exact: true }).click();
    await expect(picker.getByRole("button", { name: "Planning", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(picker.getByRole("button", { name: "Reference", exact: true })).toHaveAttribute("aria-pressed", "false");
    await picker.getByRole("button", { name: "Close organizer" }).click();
    const pageCount = context.pages().length;
    await toast.getByRole("button", { name: "Open in Keepall" }).click();
    await expect(library).toHaveURL(itemUrl);
    await expect(library.getByRole("heading", { name: "Action article", level: 1 })).toBeVisible();
    await expect(library.getByRole("link", { name: "Back to library" })).toHaveAttribute("href", "/");
    expect(context.pages()).toHaveLength(pageCount);
    // Reuse that same tab after it has navigated into the detail page.
    await source.bringToFront();
    await save();
    await toast.getByRole("button", { name: "Open in Keepall" }).click();
    await expect(library).toHaveURL(itemUrl);
    expect(context.pages()).toHaveLength(pageCount);

    // Image undo moves the image to Trash and retains its media without touching the saved link.
    await source.bringToFront();
    await worker.evaluate(async (origin) => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await saveContext({ menuItemId: "save-to-keepall", mediaType: "image", srcUrl: `${origin}/icons/icon-192.png` }, tab);
    }, origin);
    await expect(toast).toContainText("Image saved to Keepall");
    await toast.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(toast).toContainText("Save undone");
    const stored = await library.evaluate(() => new Promise<{ types: string[]; trashedTypes: string[]; assets: number }>((resolve, reject) => {
      const request = indexedDB.open("keepall");
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction(["items", "assets"], "readonly");
        const items = tx.objectStore("items").getAll();
        const assets = tx.objectStore("assets").count();
        tx.oncomplete = () => {
          db.close();
          resolve({
            types: items.result.filter((item) => item.deletedAt === undefined).map((item) => item.type),
            trashedTypes: items.result.filter((item) => item.deletedAt !== undefined).map((item) => item.type).sort(),
            assets: assets.result,
          });
        };
        tx.onerror = () => reject(tx.error);
      };
    }));
    expect(stored).toEqual({ types: ["link"], trashedTypes: ["image", "link"], assets: 1 });
    await worker.evaluate(async (origin) => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await saveContext({ menuItemId: "save-to-keepall", mediaType: "image", srcUrl: `${origin}/icons/icon-192.png` }, tab);
    }, origin);
    await expect(toast.getByRole("button", { name: "Undo", exact: true })).toBeVisible();
    await toast.getByRole("button", { name: "Organize", exact: true }).click();
    await picker.getByRole("button", { name: "Inspiration", exact: true }).click();
    await expect(toast).toContainText("Moved to Inspiration");
    await expect(toast.getByRole("button", { name: "Undo", exact: true })).toHaveCount(0);
    await expect(picker.getByRole("button", { name: "Inspiration", exact: true })).toHaveAttribute("aria-pressed", "true");
    await picker.getByRole("button", { name: "Tags", exact: true }).click();
    await picker.getByRole("button", { name: "Reference", exact: true }).click();
    await expect(picker.getByRole("button", { name: "Reference", exact: true })).toHaveAttribute("aria-pressed", "true");
    await picker.getByRole("button", { name: "Close organizer" }).click();
    await library.close();
    await source.bringToFront();
    await save();
    const newLibrary = context.waitForEvent("page");
    await toast.getByRole("button", { name: "Open in Keepall" }).click();
    const opened = await newLibrary;
    await expect(opened).toHaveURL(itemUrl);
    await expect(opened.getByRole("heading", { name: "Action article", level: 1 })).toBeVisible();
    await expect(opened.getByRole("link", { name: "Back to library" })).toHaveAttribute("href", "/");
  } finally {
    await context.close();
    await rm(profile, { recursive: true, force: true });
  }
});

test("notifications expire Undo and retry loading organizations without closing", async () => {
  test.setTimeout(60_000);
  const profile = await mkdtemp(path.join(tmpdir(), "keepall-extension-retry-"));
  const extensionPath = path.resolve("extension");
  const context = await chromium.launchPersistentContext(profile, {
    channel: "chromium", headless: true,
    args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
  });
  try {
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
    await worker.evaluate((origin) => chrome.storage.local.set({ origin }), origin);
    const source = await context.newPage();
    await source.route(`${origin}/retry-article`, (route) => route.fulfill({
      contentType: "text/html", body: "<!doctype html><title>Retry article</title><h1>Article</h1>",
    }));
    await source.goto(`${origin}/retry-article`);
    await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => {
        const attach = Element.prototype.attachShadow;
        Element.prototype.attachShadow = function (options) { return attach.call(this, { ...options, mode: "open" }); };
        // Playwright's page clock does not reach extension scripts' isolated world.
        const timerWindow: Window = window;
        const realNow = Date.now.bind(Date);
        const setTimer = timerWindow.setTimeout.bind(timerWindow);
        const clearTimer = timerWindow.clearTimeout.bind(timerWindow);
        const timers = new Map<number, { due: number; run: () => void }>();
        let offset = 0;
        Date.now = () => realNow() + offset;
        timerWindow.setTimeout = (handler: TimerHandler, delay = 0, ...args: unknown[]) => {
          if (typeof handler !== "function") return setTimer(handler, delay, ...args);
          const run = () => { timers.delete(id); handler(...args); };
          const id = setTimer(run, delay);
          timers.set(id, { due: Date.now() + delay, run });
          return id;
        };
        timerWindow.clearTimeout = (id) => { if (id !== undefined) timers.delete(id); clearTimer(id); };
        Object.assign(globalThis, { advanceNotificationClock: () => {
          offset += 61_000;
          for (const [id, timer] of [...timers]) {
            if (timer.due <= Date.now()) { clearTimer(id); timer.run(); }
          }
        } });
      } });
      await saveTab(tab);
    });
    const toast = source.locator("iframe[data-keepall-toast-frame]").contentFrame().locator(".toast");
    const undo = toast.getByRole("button", { name: "Undo", exact: true });
    const organize = toast.getByRole("button", { name: "Organize", exact: true });
    await expect(undo).toBeEnabled();
    await organize.click();
    const picker = toast.getByRole("dialog", { name: "Organize item" });
    await expect(picker.getByRole("searchbox")).toBeFocused();
    await undo.focus();
    await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => advanceNotificationClock() });
    });
    await expect(undo).toBeDisabled();
    await expect(undo).toHaveAttribute("title", /expired/);
    await expect(organize).toBeFocused();
    await expect(toast.getByRole("button", { name: "Open in Keepall" })).toBeEnabled();
    await picker.getByRole("button", { name: "Close organizer" }).click();
    await worker.evaluate(() => {
      const send = chrome.runtime.sendMessage.bind(chrome.runtime);
      let failLoad = true;
      let failMove = true;
      let failRefresh = false;
      chrome.runtime.sendMessage = (message) => {
        if (message.target === "offscreen" && message.type === "capture-collections" && failLoad) {
          failLoad = false;
          return Promise.resolve({ error: "Library temporarily unavailable." });
        }
        if (message.target === "offscreen" && message.type === "move-capture" && failMove) {
          failMove = false;
          return Promise.resolve({ error: "Could not move this item. Try again." });
        }
        if (message.target === "offscreen" && message.type === "capture-collections" && failRefresh) {
          failRefresh = false;
          return Promise.resolve({ error: "Could not refresh choices." });
        }
        if (message.target === "offscreen" && message.type === "move-capture") {
          return send(message).then((result) => { failRefresh = !result.error; return result; });
        }
        return send(message);
      };
    });
    await organize.click();
    await expect(picker.getByRole("alert")).toHaveText("Library temporarily unavailable.");
    await expect(picker).toHaveCSS("transform", "none");
    const bounds = await picker.boundingBox();
    await picker.getByRole("button", { name: "Tags", exact: true }).click();
    await picker.getByRole("button", { name: "Retry", exact: true }).click();
    await expect(picker.getByRole("searchbox", { name: "Find a tag" })).toBeFocused();
    await expect(picker.getByRole("button", { name: "Retry", exact: true })).toHaveCount(0);
    expect(await picker.boundingBox()).toEqual(bounds);
    await picker.getByRole("button", { name: "Collection", exact: true }).click();
    await picker.getByRole("searchbox").fill("Retry collection");
    const create = picker.getByRole("button", { name: "Create “Retry collection”" });
    await create.click();
    await expect(picker.getByRole("alert")).toHaveText("Could not move this item. Try again.");
    await expect(undo).toBeDisabled();
    await create.click();
    await expect(toast).toContainText("Moved to Retry collection");
    await expect(picker.getByRole("alert")).toHaveText("Saved. Could not refresh choices. Retry to continue organizing.");
    await expect(picker.getByRole("searchbox")).toBeDisabled();
    await expect(undo).toHaveCount(0);
    await picker.getByRole("button", { name: "Retry", exact: true }).click();
    await expect(picker.getByRole("searchbox")).toBeFocused();
    await expect(picker.getByRole("button", { name: "Retry collection", exact: true })).toHaveAttribute("aria-pressed", "true");
    await picker.getByRole("button", { name: "Close organizer" }).click();
    const libraryPage = context.waitForEvent("page");
    await toast.getByRole("button", { name: "Open in Keepall" }).click();
    const library = await libraryPage;
    await expect(library.getByRole("heading", { name: "Retry article", level: 1 })).toBeVisible();
    await expect(library.getByText("Retry collection", { exact: true })).toBeVisible();
  } finally {
    await context.close();
    await rm(profile, { recursive: true, force: true });
  }
});

test("extension saves a right-clicked image to the local library", async () => {
  test.setTimeout(60_000);
  const profile = await mkdtemp(path.join(tmpdir(), "keepall-extension-image-"));
  const extensionPath = path.resolve("extension");
  const context = await chromium.launchPersistentContext(profile, {
    channel: "chromium",
    headless: true,
    args: [
      `--disable-extensions-except=${extensionPath}`,
      `--load-extension=${extensionPath}`,
    ],
  });

  try {
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
    await worker.evaluate((origin) => chrome.storage.local.set({ origin }), origin);
    const grantedOrigins = await worker.evaluate(() => chrome.permissions.getAll());
    expect(grantedOrigins.origins).not.toContain("https://*/*");
    expect(grantedOrigins.origins).not.toContain("http://*/*");
    expect(grantedOrigins.origins).not.toContain("*://*/*");
    const library = await context.newPage();
    await library.goto(`${origin}/`);
    await expect(library.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();

    const source = await context.newPage();
    await source.route(`${origin}/test-image-source`, (route) => route.fulfill({
      contentType: "text/html",
      body: '<!doctype html><title>Image source</title><img alt="Keepall logo" src="/icons/icon-192.png">',
    }));
    await source.goto(`${origin}/test-image-source`);
    await expect(source.getByRole("img", { name: "Keepall logo" })).toBeVisible();
    await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => {
        const attach = Element.prototype.attachShadow;
        Element.prototype.attachShadow = function (this: Element, options: ShadowRootInit) {
          return attach.call(this, { ...options, mode: "open" });
        };
      } });
    });
    const imageUrl = `${origin}/icons/icon-192.png`;

    const first = await worker.evaluate(async (url) => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await saveContext({ menuItemId: "save-to-keepall", mediaType: "image", srcUrl: url, linkUrl: "https://destination.example/linked-image" }, tab);
      return chrome.action.getTitle({ tabId: tab.id });
    }, imageUrl);
    expect(first).toBe("Image saved to Keepall");
    await expect(source.locator("iframe[data-keepall-toast-frame]").contentFrame().locator(".toast.is-visible")).toContainText("Image saved to Keepall");
    await expect(library.locator(".library-card")).toHaveCount(1);

    const item = await library.evaluate(() => new Promise<{ type: string; sourceUrl: string; assetIds: string[]; bytes: number }>((resolve, reject) => {
      const request = indexedDB.open("keepall");
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction(["items", "assets"], "readonly");
        const itemsRequest = tx.objectStore("items").getAll();
        itemsRequest.onsuccess = () => {
          const image = itemsRequest.result[0];
          const assetRequest = tx.objectStore("assets").get(image.assetIds[0]);
          assetRequest.onsuccess = () => resolve({
            type: image.type,
            sourceUrl: image.sourceUrl,
            assetIds: image.assetIds,
            bytes: assetRequest.result.bytes.byteLength,
          });
          assetRequest.onerror = () => reject(assetRequest.error);
        };
        itemsRequest.onerror = () => reject(itemsRequest.error);
      };
    }));
    expect(item).toMatchObject({
      type: "image",
      sourceUrl: `${origin}/test-image-source`,
    });
    expect(item.bytes).toBeGreaterThan(0);

    const second = await worker.evaluate(async (url) => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await saveContext({ menuItemId: "save-to-keepall", mediaType: "image", srcUrl: url, linkUrl: "https://destination.example/linked-image" }, tab);
      return chrome.action.getTitle({ tabId: tab.id });
    }, imageUrl);
    expect(second).toBe("This image was already saved");
    await expect(library.locator(".library-card")).toHaveCount(1);

    const unsupported = await worker.evaluate(async (origin) => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await saveContext({ menuItemId: "save-to-keepall", mediaType: "image", srcUrl: `${origin}/icon.svg`, linkUrl: "https://destination.example/unsupported-image" }, tab);
      return chrome.action.getTitle({ tabId: tab.id });
    }, origin);
    expect(unsupported).toContain("PNG, JPEG, GIF, WebP, or AVIF");
    await expect(source.locator("iframe[data-keepall-toast-frame]").contentFrame().locator(".toast.is-visible"))
      .toContainText("PNG, JPEG, GIF, WebP, or AVIF");
    await expect(library.locator(".library-card")).toHaveCount(1);
  } finally {
    await context.close();
    await rm(profile, { recursive: true, force: true });
  }
});

test("extension saves a clicked link destination without opening it", async () => {
  const profile = await mkdtemp(path.join(tmpdir(), "keepall-extension-link-menu-"));
  const extensionPath = path.resolve("extension");
  const context = await chromium.launchPersistentContext(profile, {
    channel: "chromium",
    headless: true,
    args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
  });
  try {
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
    await worker.evaluate((origin) => chrome.storage.local.set({ origin }), origin);
    const library = await context.newPage();
    await library.goto(`${origin}/`);
    const source = await context.newPage();
    await source.route(`${origin}/link-source`, (route) => route.fulfill({
      contentType: "text/html",
      body: '<!doctype html><title>Source page title</title><a href="https://destination.example/article?ref=feed">An article to save</a>',
    }));
    await source.goto(`${origin}/link-source`);
    const destination = await source.getByRole("link", { name: "An article to save" }).getAttribute("href");
    const save = () => worker.evaluate(async (url) => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await saveContext({ menuItemId: "save-to-keepall", linkUrl: url }, tab);
      return chrome.action.getTitle({ tabId: tab.id });
    }, destination!);
    expect(await save()).toBe("Link saved to Keepall");
    expect(source.url()).toBe(`${origin}/link-source`);
    await expect(library.locator(".library-card")).toHaveCount(1);
    const saved = await library.evaluate(() => new Promise<{ url: string; title: string; collectionIds: string[] }>((resolve, reject) => {
      const request = indexedDB.open("keepall");
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const items = db.transaction("items", "readonly").objectStore("items").getAll();
        items.onsuccess = () => { resolve(items.result[0]); db.close(); };
        items.onerror = () => { reject(items.error); db.close(); };
      };
    }));
    expect(saved.url).toBe(destination);
    expect(saved.title).not.toBe("Source page title");
    expect(saved.collectionIds).toEqual([]);
    expect(await save()).toBe("This link was already saved");
    await expect(library.locator(".library-card")).toHaveCount(1);
    const invalid = await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await saveContext({ menuItemId: "save-to-keepall", linkUrl: "javascript:alert(1)" }, tab);
      return chrome.action.getTitle({ tabId: tab.id });
    });
    expect(invalid).toBe("This link cannot be saved to Keepall.");
    await expect(library.locator(".library-card")).toHaveCount(1);
    const permissions = await worker.evaluate(() => chrome.permissions.getAll());
    expect(permissions.origins).not.toContain("https://*/*");
    expect(permissions.origins).not.toContain("https://destination.example/*");
  } finally {
    await context.close();
    await rm(profile, { recursive: true, force: true });
  }
});

test("extension drafts stay isolated, survive failed saves, and can be discarded", async ({ page }, testInfo) => {
  await page.route(`${origin}/draft-fixture`, (route) => route.fulfill({
    contentType: "text/html", body: "<!doctype html><title>Draft fixture</title>",
  }));
  await page.goto(`${origin}/draft-fixture`);
  const bridge = await page.evaluateHandle((origin) => {
    let listener: (message: Record<string, unknown>) => void;
    let lastSave: unknown;
    const attach = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (options) {
      return attach.call(this, { ...options, mode: "open" });
    };
    Object.assign(globalThis, { chrome: { runtime: {
      getURL: (file: string) => `${origin}/${file}`,
      onMessage: { addListener: (callback: typeof listener) => { listener = callback; } },
      sendMessage: (message: unknown) => { lastSave = message; },
    } } });
    return {
      send: (message: Record<string, unknown>) => listener(message),
      lastSave: () => lastSave,
    };
  }, origin);
  await page.addScriptTag({ content: chromeI18nScript() });
  for (const file of ["drawer-styles.js", "note-preview.js", "file-capture.js", "org-picker.js", "page-ui.js"]) {
    await page.addScriptTag({ content: await readFile(path.resolve("extension", file), "utf8") });
  }
  const editorHost = page.locator("#keepall-capture-ui");
  const editor = editorHost.frameLocator("iframe");
  const note = editor.getByRole("textbox", { name: "Your note (optional)" });
  const snapshot = { id: "saved-link", title: "Saved title", noteContent: "Saved note", noteFormat: "plain", collectionIds: [], tagIds: [] };
  const organizations = { type: "organizations", collections: [], tags: [], existingLink: snapshot, collectionId: null, tagIds: [] };
  let editorId = "";
  const open = async (url = "https://example.com/article", libraryOrigin = origin, load = true) => {
    editorId = crypto.randomUUID();
    await bridge.evaluate((value, message) => value.send(message), { type: "editor", url, origin: libraryOrigin, title: "Page title", editorId });
    if (load) await bridge.evaluate((value, message) => value.send(message), { ...organizations, editorId });
  };
  const close = async (name = "Close") => {
    await editor.getByRole("button", { name, exact: true }).click();
    await expect(editorHost.locator("dialog")).toHaveCount(0);
  };

  for (const [index, siteStyle] of ["html { font-size: 10px; }", "html { zoom: .75; }", "html { zoom: 1.25; }"].entries()) {
    const pageStyles = await page.addStyleTag({ content: siteStyle });
    await open();
    await editor.locator("dialog").evaluate(async (node) => {
      await Promise.all(node.getAnimations().map((animation) => animation.finished));
    });
    const bounds = (await editor.locator("dialog").boundingBox())!;
    const surfaceBounds = (await editorHost.locator(".editor-surface").boundingBox())!;
    expect(surfaceBounds.width, siteStyle).toBeCloseTo(1280, 0);
    expect(surfaceBounds.height, siteStyle).toBeCloseTo(720, 0);
    expect(bounds.width, siteStyle).toBeCloseTo(480, 0);
    expect(bounds.height).toBeCloseTo(720, 0);
    expect(bounds.x + bounds.width).toBeCloseTo(1280, 0);
    await page.screenshot({ path: testInfo.outputPath(`drawer-site-scale-${index}.png`) });
    await editor.getByRole("button", { name: "Close", exact: true }).click({ timeout: 2000 });
    await expect(editorHost.locator("dialog")).toHaveCount(0);
    await pageStyles.evaluate((node) => node.parentNode?.removeChild(node));
  }

  await open();
  await note.fill("# Unfinished note");
  await editor.getByRole("button", { name: "Markdown", exact: true }).click();
  await editor.getByRole("textbox", { name: "Filter or new collection" }).fill("New collection");
  await editor.getByRole("textbox", { name: "Filter or new collection" }).press("Enter");
  await editor.getByRole("textbox", { name: "Filter or create tag" }).fill("New tag");
  await editor.getByRole("textbox", { name: "Filter or create tag" }).press("Enter");
  await note.press("Escape");
  await expect(editorHost.locator("dialog")).toHaveCount(0);
  await open("https://example.com/other");
  await expect(note).toHaveValue("Saved note");
  await expect(editor.getByText("Draft restored", { exact: true })).toHaveCount(0);
  await close();
  await open(undefined, "https://www.keepall.app");
  await expect(note).toHaveValue("Saved note");
  await close();

  await open();
  await expect(note).toHaveValue("# Unfinished note");
  await expect(editor.getByRole("button", { name: "Markdown", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(editor.getByRole("button", { name: "New collection", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(editor.getByRole("button", { name: "Remove tag New tag" })).toBeVisible();
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 375, height: 812 });
    await editor.locator("dialog").evaluate(async (node) => {
      await Promise.all(node.getAnimations().map((animation) => animation.finished));
    });
    await expect(editor.getByRole("button", { name: "Discard draft" })).toBeInViewport();
    await expect(editor.getByRole("button", { name: "Save changes" })).toBeInViewport();
    expect(await editor.locator("dialog").evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`restored-draft-${colorScheme}.png`) });
  }
  await close("Close drawer");
  await open(undefined, undefined, false);
  await expect(note).toHaveValue("# Unfinished note");
  await bridge.evaluate((value, message) => value.send(message), { type: "organization-error", editorId });
  await expect(editor.getByRole("button", { name: "Save", exact: true })).toBeDisabled();
  await close();

  // A newer library note must not replace the original conflict-check snapshot.
  organizations.existingLink = { ...snapshot, noteContent: "Newer library note" };
  await open();
  await editor.getByRole("button", { name: "Save changes" }).click();
  expect(await bridge.evaluate((value) => value.lastSave())).toMatchObject({
    noteContent: "# Unfinished note", noteFormat: "markdown", existingLink: snapshot,
    collectionName: "New collection", tagNames: ["New tag"],
  });
  await bridge.evaluate((value, message) => value.send(message), {
    type: "editor-feedback", editorId, success: false, message: "This link changed in Keepall.", reason: "link-changed",
  });
  await close();
  await open();
  await expect(note).toHaveValue("Newer library note\n\n# Unfinished note");
  await close("Discard draft");
  await open();
  await expect(note).toHaveValue("Newer library note");
  await expect(editor.getByText("Draft restored", { exact: true })).toHaveCount(0);
  await close();
  await open();
  await expect(editor.getByText("Draft restored", { exact: true })).toHaveCount(0);

  await editor.getByRole("textbox", { name: "Filter or new collection" }).fill("Temporary collection");
  await editor.getByRole("textbox", { name: "Filter or new collection" }).press("Enter");
  await close();
  await open();
  await editor.getByRole("button", { name: "Unsorted", exact: true }).click();
  await close();
  await open();
  await expect(editor.getByText("Draft restored", { exact: true })).toHaveCount(0);

  // Edits made before the library responds also survive closing.
  await close();
  await open(undefined, undefined, false);
  await note.fill("Typed while loading");
  await close();
  await open();
  await expect(note).toHaveValue("Newer library note\n\nTyped while loading");
  await editor.getByRole("button", { name: "Save changes" }).click();
  expect(await bridge.evaluate((value) => value.lastSave())).toMatchObject({ existingLink: organizations.existingLink });
  await bridge.evaluate((value, message) => value.send(message), {
    type: "editor-feedback", editorId, success: true, message: "Your changes were saved", actions: { id: "saved-action", canUndo: false },
  });
  await editor.getByRole("button", { name: "Open in Keepall", exact: true }).click();
  await expect(editor.locator(".save-complete").getByRole("alert")).toHaveText("Could not open Keepall. Try again.");
  await expect(editor.getByRole("button", { name: "Open in Keepall", exact: true })).toBeEnabled();
  await editor.locator(".save-complete").getByRole("button", { name: "Close", exact: true }).click();
  await expect(editorHost.locator("dialog")).toHaveCount(0);
});

const savedLink = { id: "saved-link", title: "Saved title", noteContent: "Saved note", noteFormat: "plain", collectionIds: [], tagIds: [] };

/** The drawer on a blank page, with the test standing in for the worker: `answer` is the library's reply. */
async function drawerFixture(page: Page) {
  await page.route(`${origin}/draft-fixture`, (route) => route.fulfill({
    contentType: "text/html", body: "<!doctype html><title>Draft fixture</title>",
  }));
  await page.goto(`${origin}/draft-fixture`);
  const bridge = await page.evaluateHandle((origin) => {
    let listener: (message: Record<string, unknown>) => void;
    const sent: Array<Record<string, unknown>> = [];
    const attach = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (options) {
      return attach.call(this, { ...options, mode: "open" });
    };
    Object.assign(globalThis, { chrome: { runtime: {
      getURL: (file: string) => `${origin}/${file}`,
      onMessage: { addListener: (callback: typeof listener) => { listener = callback; } },
      sendMessage: (message: Record<string, unknown>) => { sent.push(message); },
    } } });
    return {
      send: (message: Record<string, unknown>) => listener(message),
      saves: () => sent.filter((message) => message.type === "save-from-editor"),
    };
  }, origin);
  await page.addScriptTag({ content: chromeI18nScript() });
  for (const file of ["drawer-styles.js", "note-preview.js", "file-capture.js", "org-picker.js", "page-ui.js"]) {
    await page.addScriptTag({ content: await readFile(path.resolve("extension", file), "utf8") });
  }
  const host = page.locator("#keepall-capture-ui");
  const editor = host.frameLocator("iframe");
  let editorId = "";
  const send = (message: Record<string, unknown>) => bridge.evaluate((value, message) => value.send(message), { ...message, editorId });
  return {
    editor,
    note: editor.getByRole("textbox", { name: "Your note (optional)" }),
    message: editor.locator("form .fields > p[role]"),
    async open() {
      editorId = crypto.randomUUID();
      await send({ type: "editor", url: "https://example.com/article", origin, title: "Page title" });
    },
    answer: (existingLink?: object, existingNoteHasImages = false) => send({
      type: "organizations", collections: [], tags: [], collectionId: null, tagIds: [],
      ...(existingLink ? { existingLink, existingNoteHasImages } : {}),
    }),
    async close() {
      await editor.getByRole("button", { name: "Close", exact: true }).click();
      await expect(host.locator("dialog")).toHaveCount(0);
    },
    async save() {
      await editor.getByRole("button", { name: /^Save( changes)?$/ }).click();
      return (await bridge.evaluate((value) => value.saves())).at(-1);
    },
    saveCount: () => bridge.evaluate((value) => value.saves().length),
    conflict: () => send({ type: "editor-feedback", success: false, message: "This link changed in Keepall.", reason: "link-changed" }),
    failSave: (message: string) => send({ type: "editor-feedback", success: false, message }),
  };
}

test("a note typed before the library answers is saved below the saved note", { tag: "@smoke" }, async ({}, testInfo) => {
  test.setTimeout(60_000);
  const profile = await mkdtemp(path.join(tmpdir(), "keepall-extension-"));
  const extensionPath = path.resolve("extension");
  const context = await chromium.launchPersistentContext(profile, {
    channel: "chromium",
    headless: true,
    args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
  });
  try {
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
    await worker.evaluate((origin) => chrome.storage.local.set({ origin }), origin);
    const source = await context.newPage();
    await source.route("http://localhost:3200/late-answer", (route) => route.fulfill({
      contentType: "text/html", body: "<!doctype html><title>Late answer</title><h1>Late answer</h1>",
    }));
    await source.goto("http://localhost:3200/late-answer");
    await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => {
        const attach = Element.prototype.attachShadow;
        Element.prototype.attachShadow = function (this: Element, options: ShadowRootInit) {
          return attach.call(this, { ...options, mode: "open" });
        };
      } });
      await saveTab(tab, { noteContent: "# Saved note", noteFormat: "markdown" });
      // Hold the library's answer until the test has typed.
      const scope = globalThis as unknown as { sendEditorOrganizations: (...args: unknown[]) => Promise<void>; answerDrawer: () => void };
      const send = scope.sendEditorOrganizations;
      const typed = new Promise<void>((resolve) => { scope.answerDrawer = resolve; });
      scope.sendEditorOrganizations = async (...args) => { await typed; await send(...args); };
      void openEditor(tab);
    });
    const editor = source.locator("#keepall-capture-ui").frameLocator("iframe");
    const note = editor.getByRole("textbox", { name: "Your note (optional)" });
    await note.fill("Typed while loading");
    await worker.evaluate(() => (globalThis as unknown as { answerDrawer: () => void }).answerDrawer());
    await expect(editor.getByRole("heading", { name: "Edit saved link" })).toBeVisible();
    await source.screenshot({ path: testInfo.outputPath("late-answer.png"), animations: "disabled" });
    await editor.getByRole("button", { name: "Save changes" }).click();
    await expect(editor.locator(".save-complete").getByRole("button", { name: "Open in Keepall", exact: true })).toBeFocused();

    const library = await context.newPage();
    await library.goto(`${origin}/`);
    const items = await library.evaluate(() => new Promise<Array<Record<string, unknown>>>((resolve, reject) => {
      const request = indexedDB.open("keepall");
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const read = request.result.transaction("items", "readonly").objectStore("items").getAll();
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      };
    }));
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ noteContent: "# Saved note\n\nTyped while loading", noteFormat: "markdown" });
  } finally {
    await context.close();
    await rm(profile, { recursive: true, force: true });
  }
});

test("the drawer adds an unseen saved note above typed text once", async ({ page }) => {
  const drawer = await drawerFixture(page);
  const { editor, note, message } = drawer;
  await drawer.open();
  await note.fill("Typed text");
  await note.evaluate((node: HTMLTextAreaElement) => node.setSelectionRange(2, 5, "backward"));
  await drawer.answer(savedLink);
  await expect(note).toHaveValue("Saved note\n\nTyped text");
  await expect(note).toBeFocused();
  expect(await note.evaluate((node: HTMLTextAreaElement) =>
    [node.value.slice(node.selectionStart, node.selectionEnd), node.selectionDirection])).toEqual(["ped", "backward"]);
  await expect(message).toHaveText("Your saved note was added above what you typed. Check the note, then save.");
  await expect(message).toHaveRole("status");
  await expect(message).toBeInViewport({ ratio: 1 });
  await expect(note).toBeInViewport({ ratio: 1 });

  await drawer.answer(savedLink);
  await expect(note).toHaveValue("Saved note\n\nTyped text");
  await drawer.close();
  await drawer.open();
  await expect(note).toHaveValue("Saved note\n\nTyped text");
  await drawer.answer(savedLink);
  await expect(editor.getByText("Draft restored", { exact: true })).toBeVisible();
  await expect(note).toHaveValue("Saved note\n\nTyped text");
  await expect(message).toHaveText("");
  expect(await drawer.save()).toMatchObject({ noteContent: "Saved note\n\nTyped text", noteFormat: "plain", existingLink: savedLink });
});

const newerAdded = "This link changed in Keepall. Its latest note was added above yours. Check the note, then save.";
const conflictLoaded = "Loaded the latest version from Keepall. Review your changes, then save again.";

test("a conflict retry adds the newer note above the user's text, once per version", async ({ page }) => {
  const drawer = await drawerFixture(page);
  const { note, message } = drawer;
  await drawer.open();
  await note.fill("Typed text");
  await drawer.answer(savedLink);
  for (const noteContent of ["Newer note", "Newest note\n\nWith more"]) {
    await drawer.save();
    await drawer.conflict();
    await drawer.answer({ ...savedLink, noteContent });
    await expect(note).toHaveValue(`${noteContent}\n\nTyped text`);
    await expect(message).toHaveText(newerAdded);
    await expect(message).toHaveRole("alert");
    await expect(message).toBeInViewport({ ratio: 1 });
  }
  // Only the title changed: the note stays as it is.
  await drawer.save();
  await drawer.conflict();
  await drawer.answer({ ...savedLink, title: "New title", noteContent: "Newest note\n\nWith more" });
  await expect(note).toHaveValue("Newest note\n\nWith more\n\nTyped text");
  await expect(message).toHaveText(conflictLoaded);

  // Closed during the refresh, then again after the note joined.
  await drawer.save();
  await drawer.conflict();
  await drawer.close();
  const last = { ...savedLink, noteContent: "Last note", noteFormat: "markdown" };
  await drawer.open();
  await drawer.answer(last);
  await expect(note).toHaveValue("Last note\n\nTyped text");
  await expect(message).toHaveText(newerAdded);
  await drawer.close();
  await drawer.open();
  await drawer.answer(last);
  await expect(note).toHaveValue("Last note\n\nTyped text");
  expect(await drawer.save()).toMatchObject({ noteContent: "Last note\n\nTyped text", noteFormat: "markdown", existingLink: last });
});

test("a conflict retry keeps an edited saved note and the newer one", async ({ page }) => {
  const drawer = await drawerFixture(page);
  const { editor, note } = drawer;
  const markdown = { ...savedLink, noteFormat: "markdown" };
  await drawer.open();
  await drawer.answer(markdown);
  await note.fill("Saved note, edited");
  await editor.getByRole("button", { name: "Plain text", exact: true }).click();
  await drawer.save();
  await drawer.conflict();
  const newer = { ...markdown, noteContent: "Newer note" };
  await drawer.answer(newer);
  await expect(note).toHaveValue("Newer note\n\nSaved note, edited");
  expect(await drawer.save()).toMatchObject({ noteFormat: "plain", existingLink: newer });
});

test("a conflict retry does not repeat a note the user already has", async ({ page }) => {
  const drawer = await drawerFixture(page);
  const { editor, note, message } = drawer;
  const conflictWith = async (noteContent: string) => {
    await drawer.save();
    await drawer.conflict();
    await drawer.answer({ ...savedLink, noteContent });
  };
  // A save that landed although its answer was lost, then more typing.
  await drawer.open();
  await drawer.answer(savedLink);
  await note.fill("My edit");
  await drawer.save();
  await drawer.failSave("Keepall did not answer.");
  await note.fill("My edit, longer");
  await drawer.close();
  await drawer.open();
  await drawer.answer({ ...savedLink, noteContent: "My edit" });
  await expect(note).toHaveValue("My edit, longer");
  await editor.getByRole("button", { name: "Discard draft" }).click();

  // Only the format was touched: the newer note replaces the untouched text.
  await drawer.open();
  await drawer.answer(savedLink);
  await editor.getByRole("button", { name: "Markdown", exact: true }).click();
  await conflictWith("Newer note");
  await expect(note).toHaveValue("Newer note");
  await expect(message).toHaveText(conflictLoaded);
  await expect(editor.getByRole("button", { name: "Markdown", exact: true })).toHaveAttribute("aria-pressed", "true");

  // The text already holds the library's note as a paragraph.
  await note.fill("Newest note\n\nMy addition");
  await conflictWith("Newest note");
  await expect(note).toHaveValue("Newest note\n\nMy addition");
  await expect(message).toHaveText(conflictLoaded);

  // A cleared note does not hide a newer one.
  await note.fill("");
  await conflictWith("Another note");
  await expect(note).toHaveValue("Another note");
});

test("a draft closed before the library answered gets the saved note once", async ({ page }) => {
  const drawer = await drawerFixture(page);
  await drawer.open();
  await drawer.note.fill("Typed text");
  await drawer.close();
  for (let visit = 0; visit < 2; visit++) {
    await drawer.open();
    await drawer.answer(savedLink);
    await expect(drawer.note).toHaveValue("Saved note\n\nTyped text");
    await drawer.close();
  }
});

test("typing before the library answers keeps a Markdown note Markdown", async ({ page }) => {
  const drawer = await drawerFixture(page);
  const markdown = { ...savedLink, noteContent: "# Saved note", noteFormat: "markdown" };
  const pressed = drawer.editor.getByRole("button", { name: "Markdown", exact: true });
  await drawer.open();
  await drawer.note.fill("Typed text");
  await drawer.answer(markdown);
  await expect(pressed).toHaveAttribute("aria-pressed", "true");
  expect(await drawer.save()).toMatchObject({ noteContent: "# Saved note\n\nTyped text", noteFormat: "markdown" });
});

test("a note left blank or typed the same shows the saved note without a message", async ({ page }) => {
  const markdown = { ...savedLink, noteFormat: "markdown" };
  for (const typed of ["", "Saved note"]) {
    const drawer = await drawerFixture(page);
    await drawer.open();
    await drawer.note.fill("Changed my mind");
    await drawer.note.fill(typed);
    await drawer.answer(markdown);
    await expect(drawer.note).toHaveValue("Saved note");
    await expect(drawer.message).toHaveText("");
    expect(await drawer.save()).toMatchObject({ noteContent: "Saved note", noteFormat: "markdown" });
  }
});

test("typed text stays as it is when there is no saved note", async ({ page }) => {
  for (const existing of [undefined, { ...savedLink, noteContent: "" }]) {
    const drawer = await drawerFixture(page);
    await drawer.open();
    await drawer.note.fill("Typed text");
    await drawer.answer(existing);
    await expect(drawer.note).toHaveValue("Typed text");
    await expect(drawer.message).toHaveText("");
    const saved = await drawer.save();
    expect(saved).toMatchObject({ noteContent: "Typed text", noteFormat: "plain" });
    expect(saved?.existingLink).toEqual(existing);
  }
});

test("a saved note with images stays read-only and the typed text is shown", async ({ page }) => {
  const drawer = await drawerFixture(page);
  const { note, message } = drawer;
  const images = { ...savedLink, noteContent: "![Photo](keepall-image:one)", noteFormat: "markdown" };
  await drawer.open();
  await note.fill("Typed text\nSecond line");
  await drawer.answer(images, true);
  await drawer.answer(images, true);
  await expect(note).toHaveValue(images.noteContent);
  await expect(note).not.toBeEditable();
  const kept = "This note has images, so what you typed was not added. Copy it from here to add it in Keepall:\nTyped text\nSecond line";
  expect(await message.textContent()).toBe(kept);
  await drawer.close();
  await drawer.open();
  await drawer.answer(images, true);
  await expect(note).toHaveValue(images.noteContent);
  expect(await message.textContent()).toBe(kept);
  expect(await drawer.save()).toMatchObject({ noteContent: images.noteContent, noteFormat: "markdown", existingLink: images });
  await drawer.failSave("Could not save.");
  expect(await message.textContent()).toBe(`Could not save.\n${kept}`);

  // Once the images are gone from the note, the kept text can join it.
  await drawer.close();
  await drawer.open();
  await drawer.answer(savedLink);
  await expect(note).toHaveValue("Saved note\n\nTyped text\nSecond line");
});

test("text kept beside an image note returns to the field when the images or the link go", async ({ page }) => {
  const drawer = await drawerFixture(page);
  const { editor, note, message } = drawer;
  const images = { ...savedLink, noteContent: "![Photo](keepall-image:one)", noteFormat: "markdown" };
  const help = editor.locator("#keepall-note-help");
  const openWithImages = async () => {
    await drawer.open();
    await note.fill("Typed text");
    await drawer.answer(images, true);
    await expect(note).not.toBeEditable();
    await drawer.save();
    await drawer.conflict();
    // The text stays on screen while the latest version loads.
    await expect(message).toContainText("Typed text");
  };
  await openWithImages();
  await drawer.answer();
  await expect(note).toHaveValue("Typed text");
  await expect(note).toBeEditable();
  await expect(help).toBeHidden();
  await expect(message).toHaveText("This link is no longer in Keepall. Saving will add it again.");
  await expect(editor.getByRole("button", { name: "Plain text", exact: true })).toHaveAttribute("aria-pressed", "true");
  const saved = await drawer.save();
  expect(saved).toMatchObject({ noteContent: "Typed text", noteFormat: "plain" });
  expect(saved).not.toHaveProperty("existingLink");
  await drawer.failSave("Could not save.");
  await drawer.close();
  await drawer.open();
  await expect(note).toHaveValue("Typed text");
  await editor.getByRole("button", { name: "Discard draft" }).click();

  await openWithImages();
  const long = { ...savedLink, noteContent: "a".repeat(9_995) };
  await drawer.answer(long);
  await expect(note).toHaveValue(`${long.noteContent}\n\nTyped text`);
  await expect(note).toBeEditable();
  await expect(help).toBeHidden();
  await expect(note).not.toHaveAttribute("aria-describedby");
  await expect(message).toContainText("is over 10,000 characters");
  const saves = await drawer.saveCount();
  await drawer.save();
  expect(await drawer.saveCount()).toBe(saves);
});

test("a conflict that brings images keeps the user's text on screen, without the library's old note", async ({ page }) => {
  const drawer = await drawerFixture(page);
  await drawer.open();
  await drawer.note.fill("Typed text");
  await drawer.answer(savedLink);
  await drawer.save();
  await drawer.conflict();
  await drawer.answer({ ...savedLink, noteContent: "![Photo](keepall-image:one)", noteFormat: "markdown" }, true);
  await expect(drawer.note).toHaveValue("![Photo](keepall-image:one)");
  expect(await drawer.message.textContent()).toMatch(/^Loaded the latest version.*\nThis note has images.*:\nTyped text$/);
});

test("bulk import leaves the kept text on screen", async ({ page }) => {
  const drawer = await drawerFixture(page);
  await drawer.open();
  await drawer.note.fill("Typed text");
  await drawer.answer({ ...savedLink, noteContent: "![Photo](keepall-image:one)", noteFormat: "markdown" }, true);
  // The fake worker gives no answer, so the import also fails.
  await drawer.editor.getByRole("button", { name: "Bulk import" }).click();
  await expect(drawer.message).toContainText("Could not open Bulk import");
  await expect(drawer.message).toContainText("Typed text");
});

test("a saved note that is too long on its own points to Keepall", async ({ page }) => {
  const drawer = await drawerFixture(page);
  const { note, message } = drawer;
  const long = { ...savedLink, noteContent: "a".repeat(10_001) };
  const warning = "The saved note is over 10,000 characters, so this link can't be edited here. Edit it in Keepall.";
  await drawer.open();
  await note.fill("Typed text");
  await drawer.answer(long);
  await expect(note).toHaveValue(`${long.noteContent}\n\nTyped text`);
  await expect(message).toHaveText(warning);
  await note.fill("Short");
  await drawer.save();
  await expect(message).toHaveText(warning);
  expect(await drawer.saveCount()).toBe(0);

  // Shortened in Keepall as told, the note joins the draft and can be saved.
  await drawer.close();
  await drawer.open();
  await drawer.answer(savedLink);
  await expect(note).toHaveValue("Saved note\n\nShort");
  expect(await drawer.save()).toMatchObject({ noteContent: "Saved note\n\nShort", existingLink: savedLink });
});

test("notes that are too long together are not saved until shortened", async ({ page }) => {
  const drawer = await drawerFixture(page);
  const { editor, note, message } = drawer;
  const long = { ...savedLink, noteContent: "a".repeat(9_995) };
  const warning = "With your saved note added above, this note is over 10,000 characters. Shorten it to save, or edit it in Keepall.";
  await drawer.open();
  await note.fill("Typed text");
  await drawer.answer(long);
  await expect(note).toHaveValue(`${long.noteContent}\n\nTyped text`);
  await expect(message).toHaveText(warning);
  await editor.locator(".fields").evaluate((node) => { node.scrollTop = 0; });
  await drawer.save();
  await expect(message).toHaveText(warning);
  await expect(message).toBeInViewport({ ratio: 1 });
  // An edited draft that is still too long is refused in Preview too, where the field is hidden.
  await drawer.close();
  await drawer.open();
  await drawer.answer(long);
  await note.press("ControlOrMeta+End");
  await note.press("Backspace");
  await editor.getByRole("button", { name: "Preview", exact: true }).click();
  await drawer.save();
  await expect(message).toHaveText(warning);
  expect(await drawer.saveCount()).toBe(0);
  await editor.getByRole("button", { name: "Edit", exact: true }).click();
  await note.fill("Short");
  expect(await drawer.save()).toMatchObject({ noteContent: "Short", existingLink: long });
});

test("extension picker browses the full list and accepts new names", async ({ page }) => {
  await page.setContent("<div id='picker-host'></div>");
  await page.addScriptTag({ content: `globalThis.chrome = {}; ${chromeI18nScript()}` });
  await page.addScriptTag({ path: "extension/org-picker.js" });
  const picker = await page.evaluateHandle(() => {
    const host = document.querySelector("#picker-host") as HTMLElement;
    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = ".choices{display:flex;flex-wrap:wrap;gap:4px;width:180px}.pick-chip{min-height:28px;padding:4px 8px}.pick-chip[hidden]{display:none}";
    shadow.append(style);
    const createPicker = (globalThis as typeof globalThis & {
      __keepallCreateOrgPicker: (root: ShadowRoot) => {
        element: HTMLElement;
        load: (message: unknown) => void;
        selection: () => { collectionId: string | null; tagNames: string[] };
      };
    }).__keepallCreateOrgPicker;
    const result = createPicker(shadow);
    shadow.append(result.element);
    result.load({
      type: "organizations",
      collections: Array.from({ length: 8 }, (_, index) => ({ id: `collection-${index}`, name: `Collection ${index + 1}` })),
      tags: [],
      collectionId: null,
      tagIds: [],
    });
    return result;
  });

  await expect(page.getByRole("button", { name: "Browse all collections" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Collection 8" })).toHaveCount(0);
  const rows = await page.locator(".choices").first().locator("button:visible").evaluateAll((chips) =>
    new Set(chips.map((chip) => chip.getBoundingClientRect().top)).size,
  );
  expect(rows).toBeLessThanOrEqual(2);
  await page.getByRole("button", { name: "Browse all collections" }).click();
  await page.getByRole("searchbox", { name: "Search collections" }).fill("Collection 8");
  await page.getByRole("button", { name: "Collection 8" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".choices").first().getByRole("button").nth(0)).toHaveText("Collection 8");
  await expect(page.locator(".choices").first().getByRole("button").nth(1)).toHaveText("Unsorted");
  await page.getByRole("textbox", { name: "Filter or create tag" }).fill("New tag");
  await page.getByRole("textbox", { name: "Filter or create tag" }).press("Enter");

  expect(await picker.evaluate((value) => value.selection())).toMatchObject({
    collectionId: "collection-7",
    tagNames: ["New tag"],
  });
});
