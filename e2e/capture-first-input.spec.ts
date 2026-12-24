import { expect, test, type Page } from "@playwright/test";

test.use({ serviceWorkers: "block" });

// "late" answers when the test says so, "never" doesn't answer at all.
type Clipboard = { answers: "at once" | "late" | "never"; text: string };
const CLIPBOARDS: Record<string, Clipboard> = {
  "a fast, empty": { answers: "at once", text: "" },
  "a fast, filled": { answers: "at once", text: "Clipboard text" },
  "a slow, filled": { answers: "late", text: "Clipboard text" },
  "a never-answering": { answers: "never", text: "" },
};

const drawer = (page: Page) => page.getByRole("dialog", { name: "Save to Keepall", exact: true });
const field = (page: Page) => drawer(page).locator("#capture-input");

async function openLibrary(page: Page, clipboard: Clipboard) {
  await page.addInitScript(({ answers, text }) => {
    localStorage.setItem("keepall-shell-panel-open", "closed");
    const readText = () => new Promise((resolve) => {
      if (answers === "at once") resolve(text);
      else Reflect.set(window, "answerClipboard", () => { if (answers === "late") resolve(text); });
    });
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { read: async () => [], readText } });
  }, clipboard);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Save your first item", exact: true })).toBeVisible({ timeout: 20_000 });
}

/** Lets a slow clipboard answer now, then waits past the read's own time limit. */
async function clipboardSettles(page: Page) {
  await page.evaluate(() => (Reflect.get(window, "answerClipboard") as (() => void) | undefined)?.());
  await page.waitForTimeout(800);
}

/**
 * Opens the drawer and pastes before the browser has drawn a frame. The event goes to whatever has focus, and a field
 * then inserts the text. Frames are held back meanwhile, because on a quick machine one may slip in between.
 */
function openAndPaste(page: Page, kind: "text" | "image") {
  return page.evaluate((pasted) => new Promise<void>((resolve) => {
    const nextFrame = window.requestAnimationFrame;
    window.requestAnimationFrame = (callback) => window.setTimeout(() => nextFrame(callback), 100);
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
      window.requestAnimationFrame = nextFrame;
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
    await clipboardSettles(page);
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

test("the drawer opens at once while the item page's code is still downloading", async ({ page }) => {
  let release = () => {};
  const released = new Promise<void>((resolve) => { release = resolve; });
  const held: string[] = [];
  let loaded = false;
  page.once("load", () => { loaded = true; });
  await page.route(/\/_next\/static\//, async (route) => {
    if (loaded) {
      held.push(route.request().url());
      await released;
    }
    await route.continue();
  });
  await openLibrary(page, CLIPBOARDS["a fast, empty"]);
  // The library fetches that code by itself a second after it opens.
  await page.waitForTimeout(1_200);
  await expect.poll(() => held.some((url) => url.includes(".js"))).toBe(true);
  await page.keyboard.press("Alt+k");
  await page.keyboard.type("not lost");
  await expect(field(page)).toHaveValue("not lost");
  release();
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
      await clipboardSettles(page);
      await kept();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: "Discard unsaved changes?", exact: true })).toBeVisible();
    });
  }
}

test("text pasted with the keyboard right after the shortcut arrives once, and undo takes it back", async ({ page }) => {
  await openLibrary(page, CLIPBOARDS["a slow, filled"]);
  // Put real text on the browser's clipboard. Only the page's own reads are replaced.
  await page.evaluate(() => {
    const source = document.body.appendChild(document.createElement("textarea"));
    source.id = "copy-source";
    source.value = "Copied elsewhere";
    source.select();
  });
  await page.keyboard.press("ControlOrMeta+c");
  await page.evaluate(() => document.querySelector("#copy-source")?.remove());
  await page.keyboard.press("Alt+k");
  await page.keyboard.press("ControlOrMeta+v");
  await expect(field(page)).toHaveValue("Copied elsewhere");
  await clipboardSettles(page);
  await expect(field(page)).toHaveValue("Copied elsewhere");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(field(page)).toHaveValue("");
  await page.keyboard.type("typed after undo");
  await expect(field(page)).toHaveValue("typed after undo");
});

test("undoing text typed right after the shortcut empties the field, without the clipboard's text", async ({ page }) => {
  await openLibrary(page, CLIPBOARDS["a slow, filled"]);
  await page.keyboard.press("Alt+k");
  await page.keyboard.type("first");
  await clipboardSettles(page);
  // How many letters one undo takes back is up to the browser.
  for (const _letter of "first") await page.keyboard.press("ControlOrMeta+z");
  await expect(field(page)).toHaveValue("");
  await page.keyboard.type("second");
  await expect(field(page)).toHaveValue("second");
});

for (const [language, steps, committed] of [
  ["Japanese", ["n", "に", "にh", "にほ", "にほn", "にほん", "日本"], "日本"],
  ["Arabic", ["م", "مر", "مرح", "مرحب", "مرحبا"], "مرحبا"],
] as const) {
  test(`${language} text composed right after the shortcut has no lost or doubled letters`, async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "Only Chromium lets a test compose text as an input method does.");
    await openLibrary(page, CLIPBOARDS["a slow, filled"]);
    const keyboard = await page.context().newCDPSession(page);
    const compose = (text: string) => keyboard.send("Input.imeSetComposition", { text, selectionStart: text.length, selectionEnd: text.length });
    await page.keyboard.press("Alt+k");
    await compose(steps[0]);
    // The clipboard answers in the middle of the word.
    await clipboardSettles(page);
    for (const step of steps.slice(1)) await compose(step);
    await keyboard.send("Input.insertText", { text: committed });
    await page.keyboard.type(" ok");
    await expect(field(page)).toHaveValue(`${committed} ok`);
  });
}

test("without input the clipboard still fills the field, and typing follows it", async ({ page }) => {
  await openLibrary(page, CLIPBOARDS["a fast, filled"]);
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
