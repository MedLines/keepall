import { expect, test, type Page } from "@playwright/test";

test.use({ serviceWorkers: "block" });

const CLIPBOARDS = {
  "a fast, empty": { delay: 0, text: "" },
  "a fast, filled": { delay: 0, text: "Clipboard text" },
  "a slow, filled": { delay: 180, text: "Clipboard text" },
  "a never-answering": { delay: null, text: "" },
};

const drawer = (page: Page) => page.getByRole("dialog", { name: "Save to Keepall", exact: true });
const field = (page: Page) => drawer(page).locator("#capture-input");

async function openLibrary(page: Page, clipboard: { delay: number | null; text: string }) {
  await page.addInitScript(({ delay, text }) => {
    localStorage.setItem("keepall-shell-panel-open", "closed");
    const answer = (value: unknown) => new Promise((resolve) => {
      if (delay === 0) resolve(value);
      else if (delay !== null) setTimeout(resolve, delay, value);
    });
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { read: () => answer([]), readText: () => answer(text) } });
  }, clipboard);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Save your first item", exact: true })).toBeVisible();
}

/** Opens the drawer and pastes in the next task: the event goes to whatever has focus, and a field then inserts the text. */
function openAndPaste(page: Page, kind: "text" | "image") {
  return page.evaluate((pasted) => new Promise<void>((resolve) => {
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "k", code: "KeyK", altKey: true, bubbles: true, cancelable: true }));
    setTimeout(() => {
      let data: unknown = new DataTransfer();
      if (pasted === "image") {
        const png = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));
        const file = new File([png], "pasted.png", { type: "image/png" });
        // Firefox empties the items of a DataTransfer made by a script, so this stands in for one.
        data = { items: [{ kind: "file", type: file.type, getAsFile: () => file }] };
      }
      const paste = new Event("paste", { bubbles: true, cancelable: true });
      Object.defineProperty(paste, "clipboardData", { value: data });
      if ((document.activeElement ?? document.body).dispatchEvent(paste) && pasted === "text") document.execCommand("insertText", false, "Pasted text");
      resolve();
    }, 0);
  }), kind);
}

for (const [name, clipboard] of Object.entries(CLIPBOARDS)) {
  // An answer that is already there may fill the field before the first key, which then follows it.
  const expected = name === "a fast, filled" ? /^(Clipboard text)?hello from a fast typist$/ : /^hello from a fast typist$/;
  test(`typing right after the shortcut keeps every letter with ${name} clipboard`, async ({ page }) => {
    await openLibrary(page, clipboard);
    await page.keyboard.press("Alt+k");
    await page.keyboard.type("hello from a fast typist");
    await expect(field(page)).toHaveValue(expected);
    // Past any late answer and the read's own time limit.
    await page.waitForTimeout(800);
    await expect(field(page)).toHaveValue(expected);
    await expect(field(page)).toBeFocused();
    await page.keyboard.press("ControlOrMeta+Enter");
    await expect(page.getByText("Saved to your library.")).toBeVisible();
  });
}

test("Ctrl+Enter right after typing saves while the clipboard hasn't answered", async ({ page }) => {
  await openLibrary(page, CLIPBOARDS["a never-answering"]);
  await page.keyboard.press("Alt+k");
  await page.keyboard.type("quick");
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(page.getByText("Saved to your library.")).toBeVisible();
  await expect(page.locator("main")).toContainText("quick");
});

for (const name of ["a slow, filled", "a never-answering"] as const) {
  for (const kind of ["text", "image"] as const) {
    test(`${kind} pasted right after the shortcut is kept with ${name} clipboard`, async ({ page }) => {
      await openLibrary(page, CLIPBOARDS[name]);
      await openAndPaste(page, kind);
      const kept = async () => {
        if (kind === "image") await expect(drawer(page).getByLabel("1 image attached")).toBeVisible();
        await expect(field(page)).toHaveValue(kind === "text" ? "Pasted text" : "");
      };
      await kept();
      await page.waitForTimeout(800);
      await kept();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: "Discard unsaved changes?", exact: true })).toBeVisible();
    });
  }
}

test("without input the clipboard still fills the field, and typing follows it", async ({ page }) => {
  await openLibrary(page, CLIPBOARDS["a slow, filled"]);
  await page.keyboard.press("Alt+k");
  await expect(field(page)).toHaveValue("Clipboard text");
  await expect(field(page)).toBeFocused();
  await page.keyboard.type(", and more");
  await expect(field(page)).toHaveValue("Clipboard text, and more");
});

test("nothing in the drawer moves or dims while it opens and the clipboard is read, even while typing", async ({ page }) => {
  await openLibrary(page, CLIPBOARDS["a never-answering"]);
  await page.evaluate(() => {
    const looks: string[] = [];
    Reflect.set(window, "captureLooks", looks);
    const look = () => {
      const input = document.querySelector("#capture-input");
      const popup = input?.closest('[role="dialog"]');
      if (input && popup) {
        const box = input.getBoundingClientRect();
        const from = popup.getBoundingClientRect();
        const controls = [...popup.querySelectorAll("form button:not([type=submit]), form input")].map((control) => getComputedStyle(control).opacity);
        const now = JSON.stringify([getComputedStyle(input).opacity, Math.round(box.left - from.left), Math.round(box.top - from.top), Math.round(box.height), popup.scrollLeft, popup.parentElement?.scrollLeft, controls]);
        if (looks.at(-1) !== now) looks.push(now);
      }
      requestAnimationFrame(look);
    };
    look();
  });
  await page.keyboard.press("Alt+k");
  await page.keyboard.type("typed while it slides in");
  await page.waitForTimeout(1000);
  await expect(field(page)).toHaveValue("typed while it slides in");
  expect(await page.evaluate(() => Reflect.get(window, "captureLooks") as string[])).toHaveLength(1);
});
