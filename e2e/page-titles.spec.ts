import { expect, test } from "@playwright/test";
import { SEEDED, seedLibrary } from "./seed-library";

test("browser tabs name the page, with the product name last", { tag: "@smoke" }, async ({ page }) => {
  await seedLibrary(page);
  const seen: [string, string][] = [];
  const expectTitle = async (where: string, title: string) => {
    await expect(page).toHaveTitle(title);
    seen.push([where, await page.title()]);
  };

  await page.goto("/");
  await expect(page.locator(`[data-item-id="${SEEDED.link}"]`)).toBeVisible();
  await expectTitle("/", "Keepall");

  await page.goto(`/?collection=${SEEDED.collection}`);
  await expectTitle("collection", "Reading · Keepall");

  await page.goto("/?tag=seed-tag");
  await expectTitle("tag", "Design · Keepall");

  await page.goto("/?unsorted=1");
  await expectTitle("Unsorted", "Unsorted · Keepall");

  await page.goto("/?trash=1");
  await expectTitle("Trash", "Trash · Keepall");

  await page.goto(`/items/${SEEDED.link}`);
  await expectTitle("item page, direct URL", "Design article · Keepall");
  await page.getByRole("link", { name: "Back to library", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expectTitle("back to the library from the item page", "Keepall");

  await page.goto(`/?collection=${SEEDED.collection}`);
  await expectTitle("collection before opening", "Reading · Keepall");
  await page.locator(`[data-item-id="${SEEDED.link}"]`).click({ button: "right" });
  await page.getByRole("menuitem", { name: "Open full item", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Full item view", exact: true })).toBeVisible();
  await expectTitle("item opened from the library", "Design article · Keepall");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Full item view", exact: true })).toBeHidden();
  await expectTitle("after closing the item view", "Reading · Keepall");

  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await expect(page).toHaveURL(/\/settings/);
  await expectTitle("Settings, opened from the library", "General · Settings · Keepall");
  await page.getByRole("tab", { name: "Storage & backups" }).click();
  await expectTitle("Settings, Storage tab", "Storage & backups · Settings · Keepall");

  await page.goto("/review");
  await expectTitle("Review", "Review agent changes · Keepall");

  await page.evaluate(() => localStorage.setItem("keepall-language-v1", "fr"));
  await page.goto("/settings");
  await expectTitle("Settings in French", "Général · Paramètres · Keepall");

  console.log(seen.map(([where, title]) => `${where}: ${title}`).join("\n"));
});
