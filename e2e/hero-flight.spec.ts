import { expect, test, type Page } from "@playwright/test";

/**
 * A flight lasts about half a second, less than one slow round trip to a busy browser. These tests stop the page's
 * clock once the hero has arrived and step it, so they see every moment of the flight however slow the machine is.
 */
async function openHeroWithStoppedClock(page: Page, size: { width: number; height: number }) {
  await page.setViewportSize(size);
  await page.clock.install();
  await page.goto("/about");
  await expect.poll(() => page.locator(".ka-hero-library").evaluate(element => element.getAnimations().length)).toBe(0);
  // Pausing needs a time still ahead when the call arrives, so leave a slow machine room.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 10_000));
}

/** Scrolls and waits for the scroll event; the flight reacts to it when the clock next runs. */
async function scrollHeroTo(page: Page, top: number) {
  await page.evaluate(top => new Promise<void>(resolve => {
    window.addEventListener("scroll", () => resolve(), { once: true });
    scrollTo({ top, behavior: "instant" });
  }), top);
}

/** Runs the clock for `duration` ms and returns the flying icons as they were every 25 ms. */
async function recordFlight(page: Page, duration: number) {
  const frames: { at: number; icons: { opacity: number; x: number; y: number }[] }[] = [];
  for (let at = 25; at <= duration; at += 25) {
    await page.clock.runFor(25);
    frames.push({ at, icons: await page.locator("[data-flight-icon]").evaluateAll(elements => elements.map(element => {
      const { x, y } = element.getBoundingClientRect();
      return { opacity: Number(getComputedStyle(element).opacity), x, y };
    })) });
  }
  return frames;
}

async function expectFlyingIconsHidden(page: Page) {
  await expect.poll(() => page.locator("[data-flight-icon]").evaluateAll(elements => elements.every(element => getComputedStyle(element).opacity === "0"))).toBe(true);
}

test("old preview hash uses the same single hero animation", async ({ page }) => {
  await page.goto("/about#scroll-preview");
  await expect(page.locator(".ka-hero-flight-layer")).toHaveCount(1);
  await expect(page.locator(".ka-hero")).toHaveCSS("position", "relative");
  await expect.poll(() => page.locator(".ka-hero-library").evaluate(element => element.getAnimations().length)).toBe(0);
  await page.evaluate(() => scrollTo({ top: 100, behavior: "instant" }));
  await expect(page.locator(".ka-hero")).toHaveAttribute("data-hero-compact", "true");
});

test("reduced motion preserves the original icons and readable copy", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/about");
  await page.evaluate(() => window.scrollTo({ top: 240, behavior: "instant" }));
  await expect(page.locator(".ka-hero-flight-layer")).toHaveCount(0);
  await expect(page.locator(".ka-hero-copy")).toHaveCSS("opacity", "1");
  expect(await page.locator("[data-hero-icon]").evaluateAll(elements => elements.every(element => getComputedStyle(element).visibility === "visible"))).toBe(true);
  await expect(page.locator(".ka-hero")).toHaveCSS("position", "relative");
});

test("changing reduced motion during a flight restores the original icons", async ({ page }) => {
  await openHeroWithStoppedClock(page, { width: 1440, height: 900 });
  await scrollHeroTo(page, 90);
  await page.clock.runFor(150);
  await expect(page.locator('[data-flight-icon="links"]')).toHaveCSS("opacity", "1");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.resume();
  await expect(page.locator(".ka-hero-flight-layer")).toHaveCount(0);
  await expect.poll(() => page.locator("[data-hero-icon]").evaluateAll(elements => elements.every(element =>
    getComputedStyle(element).visibility === "visible" && element.getBoundingClientRect().width > 30,
  ))).toBe(true);
  await expect(page.locator(".ka-hero")).not.toHaveAttribute("data-hero-compact", "true");
});

for (const width of [2134, 1440, 390, 320]) {
  test(`auto drop finishes without more scrolling at ${width}px`, async ({ page }) => {
    const height = width === 2134 ? 1032 : 900;
    await openHeroWithStoppedClock(page, { width, height });
    const copy = await page.locator(".ka-hero-copy").boundingBox();
    expect(Math.abs(copy!.y + copy!.height / 2 - height / 2)).toBeLessThan(2);
    const trigger = await page.evaluate(() => {
      const top = Math.min(...[...document.querySelectorAll("[data-hero-icon]")].map(element => element.getBoundingClientRect().top));
      return Math.ceil(top - document.querySelector(".ka-header")!.getBoundingClientRect().bottom - 72) + 2;
    });
    const icons = page.locator("[data-flight-icon]");
    await scrollHeroTo(page, trigger);
    const takeoff = await recordFlight(page, 200);
    await expect(page.locator(".ka-hero-copy")).toHaveCSS("opacity", "1");
    const flight = [...takeoff, ...await recordFlight(page, 1050)];
    // Every icon flies, fully visible, and all of them have landed within 1250 ms.
    for (const index of [0, 1, 2, 3]) {
      const visible = flight.map(frame => frame.icons[index]).filter(icon => icon.opacity === 1);
      expect(visible.length).toBeGreaterThan(3);
      expect(Math.hypot(visible.at(-1)!.x - visible[0].x, visible.at(-1)!.y - visible[0].y)).toBeGreaterThan(15);
    }
    expect(flight.at(-1)!.icons.every(icon => icon.opacity === 0)).toBe(true);
    await expect.poll(() => page.locator("[data-hero-icon]").evaluateAll(elements => elements.every(element => element.getBoundingClientRect().width < 1))).toBe(true);
    expect(await page.evaluate(() => scrollY)).toBe(trigger);
    const landed = await icons.evaluateAll(elements => elements.map(element => {
      const box = element.getBoundingClientRect();
      const preview = document.querySelector(".ka-hero-library")!.getBoundingClientRect();
      return { inside: box.top >= preview.top && box.bottom <= preview.bottom, depth: (box.y + box.height / 2 - preview.y) / preview.height };
    }));
    expect(landed.every(point => point.inside)).toBe(true);
    expect(landed.filter(point => point.depth >= .4 && point.depth <= .65)).toHaveLength(2);
    expect(landed.filter(point => point.depth > .8)).toHaveLength(1);
    await scrollHeroTo(page, 0);
    await page.clock.runFor(1250);
    await expect(page.locator(".ka-hero-copy")).toHaveCSS("opacity", "1");
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await expect.poll(() => page.locator("[data-hero-icon]").first().evaluate(element => getComputedStyle(element).visibility)).toBe("visible");
    await scrollHeroTo(page, trigger);
    await page.clock.runFor(150);
    await expect(icons.first()).toHaveCSS("opacity", "1");
    await scrollHeroTo(page, 0);
    await page.clock.runFor(1250);
    await expect(page.locator(".ka-hero-copy")).toHaveCSS("opacity", "1");
    await expectFlyingIconsHidden(page);
  });
}

for (const width of [2134, 1440, 390, 320]) {
  // On the browser's own clock: the page measures itself twice after a resize, before and after drawing a frame, and a
  // replaced clock runs both before its next frame.
  test(`landed icons stay hidden after a resize at ${width}px`, async ({ page }) => {
    const height = width === 2134 ? 1032 : 900;
    await page.setViewportSize({ width, height });
    await page.goto("/about");
    await scrollHeroTo(page, 200);
    await expect.poll(() => page.locator("[data-hero-icon]").evaluateAll(elements => elements.every(element => getComputedStyle(element).visibility === "hidden"))).toBe(true);
    await expectFlyingIconsHidden(page);
    for (const next of [height + 40, height]) {
      await page.setViewportSize({ width, height: next });
      await expect.poll(() => page.evaluate(() => innerHeight)).toBe(next);
      await expectFlyingIconsHidden(page);
    }
  });
}

for (const width of [2134, 390]) {
  test(`fast scrolling keeps the flight visible near the library bottom at ${width}px`, async ({ page }) => {
    await openHeroWithStoppedClock(page, { width, height: 900 });
    await scrollHeroTo(page, await page.evaluate(() => scrollY + document.querySelector(".ka-hero-library")!.getBoundingClientRect().bottom - innerHeight * .8));
    const visibleLanding = () => page.evaluate(() => {
      const preview = document.querySelector(".ka-hero-library")!.getBoundingClientRect();
      return [...document.querySelectorAll("[data-flight-icon]")].some(element => {
        const box = element.getBoundingClientRect();
        return Number(getComputedStyle(element).opacity) > .2 && box.top >= preview.top + preview.height * .7 && box.bottom < innerHeight && box.top > 100;
      });
    });
    let landing = false;
    for (let elapsed = 0; !landing && elapsed < 1600; elapsed += 16) {
      await page.clock.runFor(16);
      landing = await visibleLanding();
    }
    expect(landing).toBe(true);
    await page.clock.runFor(1250);
    await expectFlyingIconsHidden(page);
    await scrollHeroTo(page, 0);
    await page.clock.runFor(1250);
    await expect.poll(() => page.locator("[data-hero-icon]").evaluateAll(elements => elements.every(element => getComputedStyle(element).visibility === "visible" && element.getBoundingClientRect().width > 30))).toBe(true);
  });
}

test("auto drop reverses mid-flight and can be sent down again", async ({ page }) => {
  await openHeroWithStoppedClock(page, { width: 1440, height: 900 });
  const trigger = await page.evaluate(() => Math.ceil(Math.min(...[...document.querySelectorAll("[data-hero-icon]")].map(element => element.getBoundingClientRect().top)) - document.querySelector(".ka-header")!.getBoundingClientRect().bottom - 72) + 2);
  const icon = page.locator('[data-flight-icon="links"]');
  await scrollHeroTo(page, trigger);
  await page.clock.runFor(200);
  await expect(icon).toHaveCSS("opacity", "1");
  await scrollHeroTo(page, trigger - 35);
  await page.clock.runFor(90);
  await expect(page.locator(".ka-hero")).toHaveAttribute("data-hero-compact", "false");
  await expect(icon).toHaveCSS("opacity", "1");
  const duringReturn = await icon.evaluate(element => new DOMMatrixReadOnly(getComputedStyle(element).transform).f);
  await scrollHeroTo(page, trigger + 30);
  await page.clock.runFor(34);
  await expect(page.locator(".ka-hero")).toHaveAttribute("data-hero-compact", "true");
  const afterRedirect = await icon.evaluate(element => new DOMMatrixReadOnly(getComputedStyle(element).transform).f);
  expect(Math.abs(afterRedirect - duringReturn)).toBeLessThan(100);
  await page.clock.runFor(1250);
  await expectFlyingIconsHidden(page);
  await scrollHeroTo(page, 0);
  await page.clock.runFor(200);
  await expect(icon).toHaveCSS("opacity", "1");
  await page.clock.runFor(1250);
  await expect.poll(() => page.locator("[data-hero-icon]").evaluateAll(elements => elements.every(element => getComputedStyle(element).visibility === "visible" && element.getBoundingClientRect().width > 30))).toBe(true);
});

test("auto drop returns its icons after a narrow resize mid flight", async ({ page }) => {
  await openHeroWithStoppedClock(page, { width: 1440, height: 900 });
  await scrollHeroTo(page, 90);
  await page.clock.runFor(150);
  await expect(page.locator('[data-flight-icon="links"]')).toHaveCSS("opacity", "1");
  await page.setViewportSize({ width: 320, height: 900 });
  await scrollHeroTo(page, 0);
  await page.clock.runFor(1250);
  await expect.poll(() => page.locator("[data-hero-icon]").evaluateAll(elements => elements.every(element =>
    getComputedStyle(element).visibility === "visible" && element.getBoundingClientRect().width > 30,
  ))).toBe(true);
  await expectFlyingIconsHidden(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("automatic flight keeps mobile copy anchored as icons leave and return", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/about");
  await expect.poll(() => page.locator(".ka-hero-library").evaluate(element => element.getAnimations().length)).toBe(0);
  const copy = page.locator(".ka-hero-copy");
  const initialTop = (await copy.boundingBox())!.y;
  await page.evaluate(() => scrollTo({ top: 100, behavior: "instant" }));
  await expect(page.locator(".ka-hero")).toHaveAttribute("data-hero-compact", "true");
  await expect.poll(() => page.locator("[data-hero-icon]").evaluateAll(elements => elements.every(element => element.getBoundingClientRect().width < 1))).toBe(true);
  expect(Math.abs((await copy.boundingBox())!.y - (initialTop - 100))).toBeLessThan(3);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect(page.locator(".ka-hero")).toHaveAttribute("data-hero-compact", "false");
  await expect.poll(() => page.locator("[data-hero-icon]").evaluateAll(elements => elements.every(element => element.getBoundingClientRect().width > 30))).toBe(true);
  expect(Math.abs((await copy.boundingBox())!.y - initialTop)).toBeLessThan(3);
});

test("early scrolling waits for the hero entrance before starting the flight", async ({ page }) => {
  // Hold the entrance from the start: on a busy machine it can be over before the test could pause it.
  await page.addInitScript(() => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(".ka-hero-library { animation-play-state: paused !important; }");
    document.adoptedStyleSheets = [sheet];
  });
  await page.goto("/about");
  await page.evaluate(() => scrollTo({ top: 100, behavior: "instant" }));
  await page.waitForTimeout(300);
  expect(await page.locator("[data-hero-icon]").evaluateAll(elements => elements.every(element =>
    getComputedStyle(element).visibility === "visible" && element.getBoundingClientRect().width > 30,
  ))).toBe(true);
  await expect(page.locator(".ka-hero")).not.toHaveAttribute("data-hero-compact", "true");
  await page.evaluate(() => { document.adoptedStyleSheets = []; });
  await expect(page.locator(".ka-hero")).toHaveAttribute("data-hero-compact", "true");
});

test("automatic flight starts after restoring an already scrolled page", async ({ page }) => {
  await page.addInitScript(() => window.addEventListener("DOMContentLoaded", () => scrollTo({ top: 100, behavior: "instant" }), { once: true }));
  await page.goto("/about");
  expect(await page.evaluate(() => scrollY)).toBe(100);
  await expect(page.locator(".ka-hero")).toHaveAttribute("data-hero-compact", "true");
  await expect.poll(() => page.locator("[data-flight-icon]").evaluateAll(elements => elements.every(element => getComputedStyle(element).opacity === "0"))).toBe(true);
  await expect.poll(() => page.locator("[data-hero-icon]").evaluateAll(elements => elements.every(element => element.getBoundingClientRect().width < 1))).toBe(true);
});
