import { expect, test, type Locator, type Page } from "@playwright/test";

// Pressing a control shrinks it to 0.96 (.ui-control:active). Tooltips and menus anchored to it must not follow that
// shrink: they measure the trigger without its own scale (src/lib/unscaled-anchor.ts).
test.use({ serviceWorkers: "block", deviceScaleFactor: 2 });

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  // Quarter speed: the 150ms press and the popups' fades then span enough frames on a busy machine.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Animation.enable");
  await cdp.send("Animation.setPlaybackRate", { playbackRate: 0.25 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Start your library", exact: true })).toBeVisible();
});

type Sample = { x: number | null; y: number | null; scale: number };

/** Samples the trigger's scale and its anchored layer's position every frame through press, hold and release. */
async function samplePress(page: Page, trigger: Locator, layer: "tooltip" | "menu", press: () => Promise<void>, release: () => Promise<void>) {
  await trigger.evaluate((element, role) => {
    const state = window as unknown as { pressSamples: Sample[]; pressStop: boolean };
    state.pressSamples = [];
    state.pressStop = false;
    const tick = () => {
      // A tooltip is the trigger's description; a menu is what the trigger controls once open.
      const popup = document.getElementById(element.getAttribute(role === "tooltip" ? "aria-describedby" : "aria-controls") ?? "");
      const positioner = popup?.parentElement;
      // Base UI keeps the positioner at opacity 0 until it has a position; from then on it must not move.
      const rect = positioner && getComputedStyle(positioner).opacity !== "0" ? positioner.getBoundingClientRect() : null;
      state.pressSamples.push({
        x: rect?.x ?? null,
        y: rect?.y ?? null,
        scale: element.getBoundingClientRect().width / (element as HTMLElement).offsetWidth,
      });
      if (!state.pressStop) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, layer);
  await page.waitForTimeout(100);
  await press();
  await page.waitForTimeout(900);
  await release();
  await page.waitForTimeout(1200);
  const samples = await page.evaluate(() => {
    const state = window as unknown as { pressSamples: Sample[]; pressStop: boolean };
    state.pressStop = true;
    return state.pressSamples;
  });
  const shown = samples.filter(sample => sample.x !== null);
  const spread = (values: number[]) => Math.max(...values) - Math.min(...values);
  return {
    // Frames where the layer is up while the trigger is scaled down: the case this guards.
    pressedFrames: shown.filter(sample => sample.scale < 0.995).length,
    shift: shown.length ? Math.max(spread(shown.map(sample => sample.x!)), spread(shown.map(sample => sample.y!))) : 0,
    minScale: Math.min(...samples.map(sample => sample.scale)),
  };
}

test("a pressed icon button shrinks without moving its tooltip", async ({ page }) => {
  const trigger = page.getByRole("button", { name: "Theme", exact: true });
  await trigger.hover();
  await expect(page.getByRole("tooltip")).toBeVisible();
  await page.waitForTimeout(300);
  const result = await samplePress(page, trigger, "tooltip", () => page.mouse.down(), () => page.mouse.up());
  expect(result.pressedFrames).toBeGreaterThan(0);
  expect(result.minScale).toBeCloseTo(0.96, 2);
  expect(result.shift).toBe(0);
});

test("a menu opened with a held Space key stays put while its trigger springs back", async ({ page }) => {
  await page.keyboard.press("Alt+k");
  await page.getByRole("textbox", { name: "Link, note, or image", exact: true }).fill("https://example.com/article");
  const trigger = page.getByRole("button", { name: "Change type", exact: true });
  await expect(trigger).toBeVisible();
  await page.waitForTimeout(400);
  await trigger.focus();
  const result = await samplePress(page, trigger, "menu", () => page.keyboard.down("Space"), () => page.keyboard.up("Space"));
  await expect(page.getByRole("menu")).toBeVisible();
  expect(result.pressedFrames).toBeGreaterThan(0);
  expect(result.minScale).toBeCloseTo(0.96, 2);
  expect(result.shift).toBe(0);
});
