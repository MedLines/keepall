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
