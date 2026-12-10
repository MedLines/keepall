import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import { chromeI18nScript } from "../src/app/extension-test-i18n";

async function openToastPage(page: Page, sendMessage: "ok" | "fail" = "ok") {
  await page.clock.install();
  await page.setContent("<!doctype html><body><button id='page-action'>Page action</button></body>");
  const bridge = await page.evaluateHandle((mode) => {
    let listener: (message: Record<string, unknown>) => void;
    const attach = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (options) {
      return attach.call(this, { ...options, mode: "open" });
    };
    Object.assign(globalThis, { chrome: { runtime: {
      getURL: () => "data:font/woff2;base64,",
      onMessage: { addListener: (callback: typeof listener) => { listener = callback; } },
      sendMessage: async (message: unknown) => {
        const sent = globalThis as { __sent?: unknown[] };
        sent.__sent = [...(sent.__sent ?? []), message];
        return mode === "fail" ? { success: false, error: "Nope" } : { success: true };
      },
    } } });
    return { send: (message: Record<string, unknown>) => listener(message) };
  }, sendMessage);
  await page.addScriptTag({ content: chromeI18nScript() });
  for (const file of ["drawer-styles.js", "note-preview.js", "file-capture.js", "org-picker.js", "toast-collections.js", "page-ui.js"]) {
    await page.addScriptTag({ path: path.resolve("extension", file) });
  }
  // The notice renders in its own frame, so every locator reaches into it.
  const frame = page.locator("iframe[data-keepall-toast-frame]").contentFrame();
  return { bridge, frame, toast: frame.locator(".toast") };
}

test("a failure notice stays on screen", async ({ page }) => {
  const { bridge, toast } = await openToastPage(page);
  await bridge.evaluate((value) => value.send({ type: "toast-feedback", message: "Could not save", success: false }));
  await expect(toast).toContainText("Could not save");
  await page.clock.runFor(30_000);
  await expect(toast).toBeVisible();
  await toast.getByRole("button", { name: "Dismiss notification" }).click();
  await page.clock.runFor(1000);
  await expect(toast).toHaveCount(0);
});

test("a failed action keeps its error on screen", async ({ page }) => {
  const { bridge, toast } = await openToastPage(page, "fail");
  await bridge.evaluate((value) => value.send({
    type: "toast-feedback", message: "Link saved to Keepall", success: true,
    actions: { id: "action", canUndo: false, canScreenshot: false },
  }));
  await expect(toast).toContainText("Link saved to Keepall");
  await toast.getByRole("button", { name: "Open in Keepall" }).click();
  await expect(toast).toContainText("Nope");
  await page.clock.runFor(30_000);
  await expect(toast).toBeVisible();
  await expect(toast).toContainText("Nope");
});

test("a hidden tab pauses the dismiss timer", async ({ page }) => {
  const { bridge, toast } = await openToastPage(page);
  await bridge.evaluate((value) => value.send({ type: "toast-feedback", message: "Link saved to Keepall", success: true }));
  await expect(toast).toBeVisible();
  const setHidden = (hidden: boolean) => page.evaluate((value) => {
    Object.defineProperty(document, "hidden", { value, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);
  await setHidden(true);
  await page.clock.runFor(30_000);
  await expect(toast).toBeVisible();
  await setHidden(false);
  await page.clock.runFor(9000);
  await expect(toast).toHaveCount(0);
});

test("an access failure offers Open settings", async ({ page }) => {
  const { bridge, toast } = await openToastPage(page);
  await bridge.evaluate((value) => value.send({ type: "toast-feedback", message: "x", success: false, actions: { settings: "general" } }));
  await expect(toast.getByRole("button", { name: "Open in Keepall" })).toHaveCount(0);
  await toast.getByRole("button", { name: "Open settings" }).click();
  expect(await page.evaluate(() => (globalThis as { __sent?: unknown[] }).__sent)).toContainEqual({ type: "open-options", section: "general" });
  await page.clock.runFor(1000);
  await expect(toast).toHaveCount(0);
});

const savedWithActions = { canUndo: true, canScreenshot: false };

test("save notices are announced in a live region without button names", async ({ page }) => {
  const { bridge, frame, toast } = await openToastPage(page);
  await bridge.evaluate((value, actions) => value.send({ type: "toast-feedback", message: "Link saved to Keepall", success: true, actions: { id: "a", ...actions } }), savedWithActions);
  await page.clock.runFor(100);
  await expect(frame.locator("[role=status]")).toHaveText("Link saved to Keepall");
  await expect(toast).not.toHaveAttribute("role", /.*/);
});

test("a failure is announced in the alert region", async ({ page }) => {
  const { bridge, frame } = await openToastPage(page);
  await bridge.evaluate((value) => value.send({ type: "toast-feedback", message: "Could not save", success: false }));
  await page.clock.runFor(100);
  await expect(frame.locator("[role=alert]")).toHaveText("Could not save");
});

test("Undo updates the notice in place and keeps focus", async ({ page }) => {
  const { bridge, frame, toast } = await openToastPage(page);
  await bridge.evaluate((value, actions) => value.send({ type: "toast-feedback", message: "Link saved to Keepall", success: true, actions: { id: "a", ...actions } }), savedWithActions);
  await toast.getByRole("button", { name: "Undo" }).focus();
  await page.keyboard.press("Enter");
  await expect(toast.locator(".toast-label")).toHaveText("Save undone");
  await expect(toast.locator(".toast-actions")).toHaveCount(0);
  await expect(toast.getByRole("button", { name: "Dismiss notification" })).toBeFocused();
  await page.clock.runFor(100);
  await expect(frame.locator("[role=status]")).toHaveText("Save undone");
});

test("a new notice waits for a running action", async ({ page }) => {
  const { bridge, toast } = await openToastPage(page);
  await page.evaluate(() => {
    const runtime = (globalThis as unknown as { chrome: { runtime: { sendMessage: unknown } } }).chrome.runtime;
    runtime.sendMessage = () => new Promise((resolve) => { (globalThis as { __resolve?: unknown }).__resolve = resolve; });
  });
  await bridge.evaluate((value, actions) => value.send({ type: "toast-feedback", message: "Link saved to Keepall", success: true, actions: { id: "a", ...actions } }), savedWithActions);
  await toast.getByRole("button", { name: "Undo" }).click();
  await bridge.evaluate((value) => value.send({ type: "toast-feedback", message: "Text saved to Keepall", success: true }));
  await expect(toast.locator(".toast-label")).toHaveText("Undoing save…");
  await page.evaluate(() => (globalThis as unknown as { __resolve: (value: unknown) => void }).__resolve({ success: true }));
  await expect(toast.locator(".toast-label")).toHaveText("Text saved to Keepall");
});

test("focus returns to the page when a focused notice is dismissed", async ({ page }) => {
  const { bridge, toast } = await openToastPage(page);
  await page.locator("#page-action").focus();
  await bridge.evaluate((value) => value.send({ type: "toast-feedback", message: "Could not save", success: false }));
  await page.keyboard.press("Tab");
  await toast.getByRole("button", { name: "Dismiss notification" }).focus();
  await page.keyboard.press("Enter");
  await page.clock.runFor(1000);
  await expect(toast).toHaveCount(0);
  await expect(page.locator("#page-action")).toBeFocused();
});

test("the focus command moves to the notice actions and holds the notice", async ({ page }) => {
  const { bridge, toast } = await openToastPage(page);
  await page.locator("#page-action").focus();
  await bridge.evaluate((value) => value.send({
    type: "toast-feedback", message: "Link saved to Keepall", success: true, focusShortcut: "Alt+Shift+K",
    actions: { id: "action", canUndo: false, canScreenshot: false },
  }));
  await expect(toast).toBeVisible();
  await expect(toast.getByRole("group", { name: "Save actions" })).toHaveAccessibleDescription(/Alt\+Shift\+K/);
  await bridge.evaluate((value) => value.send({ type: "focus-toast" }));
  await expect(toast.getByRole("button", { name: "Open in Keepall" })).toBeFocused();
  await page.clock.runFor(30_000);
  await expect(toast).toBeVisible();
});

test("the focus command does nothing without a notice", async ({ page }) => {
  const { bridge } = await openToastPage(page);
  await page.locator("#page-action").focus();
  await bridge.evaluate((value) => value.send({ type: "focus-toast" }));
  await expect(page.locator("#page-action")).toBeFocused();
});

// Chrome can keep the frame's :hover after the pointer leaves straight out of the viewport (the notice
// touches its top edge). Headless Chromium never sets :hover in the frame, so these tests pin it on.
async function hoverWithStaleHover(page: Page, toast: ReturnType<Page["locator"]>) {
  const card = (await toast.locator(".toast-card").boundingBox())!;
  await page.mouse.move(card.x + card.width / 2, card.y + card.height / 2, { steps: 4 });
  await page.locator("iframe[data-keepall-toast-frame]").evaluate((frame: HTMLIFrameElement) => {
    const proto = (frame.contentWindow as unknown as typeof globalThis).Element.prototype;
    const matches = proto.matches;
    proto.matches = function (selector: string) { return selector === ":hover" || matches.call(this, selector); };
  });
}

test("a hover that the frame never clears does not hold the notice once the pointer is on the page", async ({ page }) => {
  const { bridge, toast } = await openToastPage(page);
  await bridge.evaluate((value, actions) => value.send({ type: "toast-feedback", message: "Link saved to Keepall", success: true, actions: { id: "a", ...actions } }), savedWithActions);
  await hoverWithStaleHover(page, toast);
  await page.clock.runFor(30_000);
  await expect(toast).toBeVisible();
  await page.mouse.move(200, 600, { steps: 4 });
  await page.clock.runFor(9000);
  await expect(toast).toHaveCount(0);
});

test("coming back to the tab ends a hover the notice missed", async ({ page }) => {
  const { bridge, toast } = await openToastPage(page);
  await bridge.evaluate((value, actions) => value.send({ type: "toast-feedback", message: "Link saved to Keepall", success: true, actions: { id: "a", ...actions } }), savedWithActions);
  await hoverWithStaleHover(page, toast);
  const setHidden = (hidden: boolean) => page.evaluate((value) => {
    Object.defineProperty(document, "hidden", { value, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);
  await setHidden(true);
  await setHidden(false);
  await page.clock.runFor(9000);
  await expect(toast).toHaveCount(0);
});

test("clicking back on the page after focusing the notice lets it go", async ({ page }) => {
  const { bridge, toast } = await openToastPage(page);
  await bridge.evaluate((value, actions) => value.send({ type: "toast-feedback", message: "Link saved to Keepall", success: true, actions: { id: "a", ...actions } }), savedWithActions);
  await bridge.evaluate((value) => value.send({ type: "focus-toast" }));
  await expect(toast.getByRole("button", { name: "Open in Keepall" })).toBeFocused();
  await page.clock.runFor(30_000);
  await expect(toast).toBeVisible();
  await page.locator("#page-action").click();
  await page.mouse.move(5, 700);
  await page.clock.runFor(9000);
  await expect(toast).toHaveCount(0);
});
