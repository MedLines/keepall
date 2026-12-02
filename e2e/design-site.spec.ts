import { expect, test } from "@playwright/test";

test("the design site loads at /design and its pages link to each other", { tag: "@smoke" }, async ({ page }) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));

  await page.goto("/design");
  await expect(page).toHaveTitle("Keepall Design");
  await expect(page.getByRole("heading", { level: 1, name: "Keepall Design" })).toBeVisible();

  const pages = page.getByRole("navigation", { name: "Design system pages" });
  await pages.getByRole("link", { name: "Colors", exact: true }).click();
  await expect(page).toHaveURL(/\/design\/colors$/);
  await expect(page).toHaveTitle("Colors · Keepall Design");
  await expect(page.getByRole("heading", { level: 1, name: "Colors" })).toBeVisible();

  await page.goto("/design/button");
  await expect(page.getByRole("heading", { level: 1, name: "Button" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("the Motion page's drawer curve opens on Play and closes on Replay, tracing the curve each time", async ({ page }) => {
  await page.goto("/design/motion");
  const card = page.locator("div").filter({ has: page.getByText("ease-drawer", { exact: true }) }).filter({ has: page.locator("[data-easing-dot]") }).last();
  const dot = card.locator("[data-easing-dot]");
  const drawer = card.locator(".ui-drawer-popup");
  await card.scrollIntoViewIfNeeded();
  // Every position the dot takes, so a run that only jumps to its end fails.
  await dot.evaluate((element) => {
    const seen: string[] = [];
    (window as unknown as { dotPositions: string[] }).dotPositions = seen;
    new MutationObserver(() => seen.push(element.getAttribute("cx") ?? "")).observe(element, { attributes: true, attributeFilter: ["cx"] });
  });
  const traced = async (from: string, to: string) => {
    await expect(dot).toHaveAttribute("cx", to);
    const positions = await page.evaluate(() => (window as unknown as { dotPositions: string[] }).dotPositions.splice(0));
    expect(positions.some((cx) => cx !== from && cx !== to), positions.join(" ")).toBe(true);
  };

  await card.getByRole("button", { name: "Play" }).click();
  await expect(drawer).toBeVisible();
  await traced("0", "100");

  await card.getByRole("button", { name: "Replay" }).click();
  await expect(drawer).toHaveCount(0);
  await traced("100", "0");

  await card.getByRole("button", { name: "Replay" }).click();
  await expect(drawer).toBeVisible();
  await traced("0", "100");
});
