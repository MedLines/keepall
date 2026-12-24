import { expect, test, type Locator, type Page } from "@playwright/test";
import { SEEDED, seedLibrary } from "./seed-library";

test.use({ serviceWorkers: "block" });

const changedElsewhere = "This item changed somewhere else, so your changes aren't saved yet.";
const editor = (page: Page) => page.getByRole("dialog", { name: /^Edit / });
const saveButton = (page: Page) => editor(page).getByRole("button", { name: /^Save (changes|note)$/ });

async function openEditor(page: Page, id: string, button: string): Promise<Locator> {
  await page.goto(`/items/${id}`);
  await page.getByRole("button", { name: button, exact: true }).click();
  await expect(editor(page)).toBeVisible();
  return editor(page);
}

async function save(page: Page) {
  await saveButton(page).click();
  await expect(editor(page)).toHaveCount(0);
}

for (const width of [390, 1280]) {
  test.describe(`at ${width}px`, () => {
    test.use({ viewport: { width, height: 844 } });

    test.beforeEach(async ({ page }) => { await seedLibrary(page); });

    for (const kind of [
      { name: "link", id: SEEDED.link, edit: "Edit details", notes: "My note (optional)" },
      { name: "PDF", id: SEEDED.pdf, edit: "Edit document", notes: "Notes" },
    ]) {
      test(`the second tab to save a ${kind.name} sees the first tab's notes and title`, async ({ page, context }) => {
        const mine = await openEditor(page, kind.id, kind.edit);
        const other = await context.newPage();
        const theirs = await openEditor(other, kind.id, kind.edit);
        await theirs.getByLabel(kind.notes, { exact: true }).fill("From the first tab");
        await theirs.getByLabel("Title", { exact: true }).fill("First title");
        await save(other);

        await page.bringToFront();
        await mine.getByLabel(kind.notes, { exact: true }).fill("From the second tab");
        await mine.getByLabel("Title", { exact: true }).fill("Second title");
        await saveButton(page).click();
        await expect(mine.getByRole("alert")).toContainText(changedElsewhere);
        await expect(mine.getByText("Newer version: First title", { exact: true })).toBeVisible();

        const add = mine.getByRole("button", { name: "Add newer text below", exact: true });
        await expect(add).toBeInViewport();
        await add.click();
        const notes = mine.getByLabel(kind.notes, { exact: true });
        await expect(notes).toHaveValue("From the second tab\n\n---\n\nFrom the first tab");
        await expect(notes).toBeFocused();
        await save(page);

        await other.reload();
        await expect(other.getByRole("heading", { level: 1, name: "Second title" })).toBeVisible();
        await expect(other.getByText("From the first tab")).toBeVisible();
        await expect(other.getByText("From the second tab")).toBeVisible();
      });
    }

    test("an open link editor keeps its text when another tab moves the link to Trash", async ({ page, context }) => {
      const mine = await openEditor(page, SEEDED.link, "Edit details");
      const notes = mine.getByLabel("My note (optional)");
      await notes.fill("Not saved yet");
      const other = await context.newPage();
      await other.goto(`/items/${SEEDED.link}`);
      await other.getByRole("button", { name: "Move link to Trash", exact: true }).click();
      await other.getByRole("dialog").getByRole("button", { name: "Move to Trash", exact: true }).click();
      await expect(other).toHaveURL(/\/$/);

      await page.bringToFront();
      await page.evaluate(() => window.dispatchEvent(new Event("focus")));
      await saveButton(page).click();
      await expect(mine.getByRole("alert")).toBeVisible();
      await expect(notes).toHaveValue("Not saved yet");
    });

    test("Escape closes a note's editor, then the note", async ({ page }) => {
      await page.goto("/");
      await page.locator(`[data-item-id="${SEEDED.note}"]`).focus();
      await page.keyboard.press("Enter");
      const viewer = page.locator("[data-item-route-viewer]");
      const edit = viewer.getByRole("button", { name: "Edit note", exact: true });
      await edit.click();
      await expect(editor(page).getByLabel("Note content")).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(editor(page)).toHaveCount(0);
      await expect(edit).toBeFocused();

      await edit.click();
      await editor(page).getByLabel("Note content").fill("Changed");
      await save(page);
      await expect(edit).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(viewer).toHaveCount(0);
      await expect(page).toHaveURL(/\/$/);
    });
  });
}
