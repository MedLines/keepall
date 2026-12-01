import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { SEEDED, seedLibrary } from "./seed-library";

// The rendering half of the button spec (docs/interface-conventions.md, "Design tokens and controls"): lint sees
// classNames, this sees pixels. Every visible .ui-button and .ui-icon-button in every Storybook story and the main app
// routes must match its size, and the controls in one toolbar row ([data-toolbar-row]) must share one height.
// Run with `pnpm test:buttons` (playwright.button-spec.config.ts).

/** Documented exceptions. A button inside (or matching) a selector here is not measured. */
const ALLOWLIST: Array<{ selector: string; reason: string }> = [
  { selector: ".ui-icon-button.size-14", reason: "The focused image viewer's 56px slide arrows, large touch targets at the screen edges with a 24px glyph." },
  { selector: ".ui-icon-button.size-6", reason: "The 24px remove-image button on a draft thumbnail's corner, too small for a 32px square." },
  { selector: ".ui-icon-button.w-auto", reason: "The type filter trigger with two or more types chosen widens to show each type glyph." },
  { selector: "label.ui-control, .ui-control:has(> input[type='radio'])", reason: "Radio cards use .ui-control for their surface, not a button size." },
  { selector: ".media-viewer-zoom", reason: "The viewer's zoom menu follows --viewer-control-size like the toolbar's other controls: 44px on item pages, 36px with text-xs in Quick Preview (library-content.css)." },
  { selector: "[data-row-part]", reason: "Row parts: the 28px remove in a card's tag row, the 24px remove in a capture tag chip and the 28px sidebar row action are sized by the row or chip they sit in, not standalone buttons." },
];

type Size = "xs" | "sm" | "md" | "lg";
const TEXT: Record<Size, { height: number; px: number; iconPx: number; gap: number; font: number; icon: number }> = {
  xs: { height: 28, px: 10, iconPx: 8, gap: 4, font: 12, icon: 14 },
  sm: { height: 32, px: 12, iconPx: 10, gap: 6, font: 14, icon: 16 },
  md: { height: 36, px: 12, iconPx: 10, gap: 6, font: 14, icon: 16 },
  lg: { height: 44, px: 16, iconPx: 12, gap: 6, font: 16, icon: 18 },
};
const WEIGHT = 500;
const ICON_SQUARES = [32, 36, 44];
const ICON_GLYPH = 18;
/** A usual Hugeicons glyph's ink starts 1.25 of its 24 viewBox units in from each side. */
const GLYPH_INSET = 1.25 / 24;
const TOLERANCE = 0.5;
const INK_TOLERANCE = 1.5;
const SCALE = 2;

type Child = { tag: string; auto: boolean; left: number; right: number; top: number; bottom: number; width: number; height: number; marginStart: number; marginEnd: number; fontSize: number; fontWeight: number };
type Measured = {
  index: number; kind: "text" | "icon"; size: Size | null; label: string; rtl: boolean;
  width: number; contentWidth: number; height: number; borderStart: number; paddingStart: number; paddingEnd: number; gap: number; children: Child[];
};
type Row = { label: string; lines: Array<Array<{ label: string; height: number }>> };

/** Runs in the page: tags every measurable button with data-button-spec and returns its geometry. */
function collect(allowlist: string[]): { buttons: Measured[]; rows: Row[] } {
  const visible = (element: Element) => {
    const rect = element.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return false;
    const style = getComputedStyle(element);
    if (style.position === "absolute" && style.clip.startsWith("rect(0")) return false;
    return element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  const allowed = (element: Element) => allowlist.some((selector) => element.closest(selector));
  const labelOf = (element: Element) => (element.getAttribute("aria-label") || element.getAttribute("placeholder") || (element as HTMLElement).innerText || element.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60) || `<${element.tagName.toLowerCase()} class="${element.className}">`;
  const px = (value: string) => Number.parseFloat(value) || 0;

  const buttons: Measured[] = [];
  document.querySelectorAll("[data-button-spec]").forEach((element) => element.removeAttribute("data-button-spec"));
  document.querySelectorAll(".ui-button, .ui-icon-button").forEach((element) => {
    if (!(element instanceof HTMLElement) || !visible(element) || allowed(element)) return;
    const style = getComputedStyle(element);
    const index = buttons.length;
    element.setAttribute("data-button-spec", String(index));
    const width = element.offsetWidth;
    const hasText = [...element.childNodes].some((node) => (node instanceof Element ? node.tagName !== "svg" && visible(node) : !!node.textContent?.trim()));
    // A text button's content is measured hugged (max-content, packed at the start), so the spacing read is the
    // button's own: a w-full or justify-between placement can't spread it, and a margin on the icon or label shows.
    // ink() hugs the same way for its screenshot.
    // Margins before hugging: one that changes when hugged is auto (ms-auto pushing an icon to the end).
    const placedMargins = [...element.children].map((child) => getComputedStyle(child).marginInlineStart + getComputedStyle(child).marginInlineEnd);
    const saved = element.getAttribute("style");
    if (hasText) element.style.cssText += ";width:max-content!important;justify-content:flex-start!important";
    const rect = element.getBoundingClientRect();
    // Sizes from layout, so a transform (press, open animation) can't skew them.
    const scale = element.offsetWidth ? rect.width / element.offsetWidth : 1;
    const contentWidth = element.offsetWidth;
    // Element children, and bare text, which a text button lays out like a label element.
    const children = [...element.childNodes].flatMap((node) => {
      let box: DOMRect;
      let childStyle: CSSStyleDeclaration;
      if (node instanceof Element) {
        if (!visible(node)) return [];
        box = node.getBoundingClientRect();
        childStyle = getComputedStyle(node);
      } else if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
        const range = document.createRange();
        range.selectNodeContents(node);
        box = range.getBoundingClientRect();
        childStyle = style;
      } else return [];
      const auto = node instanceof Element && placedMargins[[...element.children].indexOf(node)] !== childStyle.marginInlineStart + childStyle.marginInlineEnd;
      return [{
        tag: node instanceof Element ? node.tagName.toLowerCase() : "#text", auto,
        left: (box.left - rect.left) / scale, right: (box.right - rect.left) / scale, top: (box.top - rect.top) / scale, bottom: (box.bottom - rect.top) / scale,
        width: box.width / scale, height: box.height / scale,
        marginStart: node instanceof Element ? px(childStyle.marginInlineStart) : 0, marginEnd: node instanceof Element ? px(childStyle.marginInlineEnd) : 0,
        fontSize: px(childStyle.fontSize), fontWeight: Number(childStyle.fontWeight),
      }];
    });
    if (hasText) {
      if (saved === null) element.removeAttribute("style");
      else element.setAttribute("style", saved);
    }
    const size = (["xs", "sm", "md", "lg"] as const).find((name) => element.classList.contains(`ui-button-${name}`)) ?? null;
    buttons.push({
      index, kind: element.classList.contains("ui-button") ? "text" : "icon", size, label: labelOf(element), rtl: style.direction === "rtl",
      width, contentWidth, height: element.offsetHeight, borderStart: px(style.borderInlineStartWidth),
      paddingStart: px(style.paddingInlineStart), paddingEnd: px(style.paddingInlineEnd), gap: px(style.columnGap), children,
    });
  });

  const CONTROLS = ".ui-button, .ui-icon-button, .ui-field, .ui-control";
  const rows = [...document.querySelectorAll("[data-toolbar-row]")].filter(visible).map((row) => {
    const controls = [...row.querySelectorAll(CONTROLS)].filter((element) => visible(element) && !allowed(element) && !element.parentElement?.closest(CONTROLS))
      .map((element) => ({ label: labelOf(element), height: (element as HTMLElement).offsetHeight, center: element.getBoundingClientRect().top + element.getBoundingClientRect().height / 2 }))
      .sort((left, right) => left.center - right.center);
    const lines: Array<Array<{ label: string; height: number; center: number }>> = [];
    for (const control of controls) {
      const line = lines.at(-1);
      if (line && Math.abs(line[0].center - control.center) < 8) line.push(control);
      else lines.push([control]);
    }
    return { label: labelOf(row).slice(0, 40), lines: lines.map((line) => line.map(({ label, height }) => ({ label, height }))) };
  });
  return { buttons, rows };
}

const off = (measured: number, expected: number, tolerance = TOLERANCE) => Math.abs(measured - expected) > tolerance;
const fmt = (value: number) => `${Math.round(value * 10) / 10}px`;

/** Geometry problems for one button, as "what: measured, expected". */
function geometry(button: Measured): string[] {
  const problems: string[] = [];
  const icons = button.children.filter((child) => child.tag === "svg");
  const texts = button.children.filter((child) => child.tag !== "svg");
  if (button.kind === "icon") {
    if (!ICON_SQUARES.includes(button.height)) problems.push(`height ${fmt(button.height)}, expected one of ${ICON_SQUARES.join(", ")}px`);
    if (off(button.width, button.height)) problems.push(`width ${fmt(button.width)}, expected a square (${fmt(button.height)})`);
    for (const icon of icons) if (off(icon.width, ICON_GLYPH) || off(icon.height, ICON_GLYPH)) problems.push(`icon ${fmt(icon.width)}×${fmt(icon.height)}, expected ${ICON_GLYPH}px`);
    return problems;
  }
  if (!button.size) return ["no ui-button-xs, -sm, -md or -lg class: use buttonClassName({ size }) or <Button size>"];
  const spec = TEXT[button.size];
  if (off(button.height, spec.height)) problems.push(`height ${fmt(button.height)}, expected ${spec.height}px`);
  for (const icon of icons) if (off(icon.width, spec.icon) || off(icon.height, spec.icon)) problems.push(`icon ${fmt(icon.width)}×${fmt(icon.height)}, expected ${spec.icon}px`);
  for (const text of texts) {
    if (off(text.fontSize, spec.font)) problems.push(`font-size ${fmt(text.fontSize)}, expected ${spec.font}px`);
    if (text.fontWeight !== WEIGHT) problems.push(`font-weight ${text.fontWeight}, expected ${WEIGHT}`);
  }
  if (off(button.gap, spec.gap)) problems.push(`gap ${fmt(button.gap)}, expected ${spec.gap}px`);
  if (!texts.length) {
    // A label hidden at this width leaves an icon-only square.
    if (off(button.width, button.height)) problems.push(`width ${fmt(button.width)}, expected a square (${fmt(button.height)}) with its label hidden`);
    return problems;
  }
  const first = button.children[0];
  const last = button.children.at(-1)!;
  const start = first.tag === "svg" ? spec.iconPx : spec.px;
  const end = last.tag === "svg" ? spec.iconPx : spec.px;
  if (off(button.paddingStart, start)) problems.push(`start padding ${fmt(button.paddingStart)}, expected ${start}px (${first.tag === "svg" ? "icon" : "text"} side)`);
  if (off(button.paddingEnd, end)) problems.push(`end padding ${fmt(button.paddingEnd)}, expected ${end}px (${last.tag === "svg" ? "icon" : "text"} side)`);
  return problems;
}

/** Horizontal ink extent (CSS px from the button's start edge) inside one child's box, from an element screenshot. */
type Pixels = { data: Buffer; width: number; height: number };
function inkSpan(pixels: Pixels, child: Child, background: number[]): { left: number; right: number } | null {
  const { data, width, height } = pixels;
  // The child's own columns, so a neighbour's antialiasing can't leak in. Text rows stay in the middle band, clear of
  // the pill's curved border at the ends; an icon's rows are its box.
  // An icon skips the one device pixel at each edge of its box: at xs a narrow glyph's pulled-in box abuts the label
  // (4px gap, -4px margin), and the label's antialiasing would read as icon ink. A glyph's own ink starts further in.
  const edge = child.tag === "svg" ? 1 : 0;
  const x0 = Math.max(2 * SCALE, Math.round(child.left * SCALE) + edge);
  const x1 = Math.min(width - 2 * SCALE, Math.round(child.right * SCALE) - edge);
  const y0 = Math.max(3 * SCALE, Math.round(child.tag === "svg" ? child.top * SCALE : height * 0.3));
  const y1 = Math.min(height - 3 * SCALE, Math.round(child.tag === "svg" ? child.bottom * SCALE : height * 0.7));
  const diff = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    return Math.abs(data[i] - background[0]) + Math.abs(data[i + 1] - background[1]) + Math.abs(data[i + 2] - background[2]);
  };
  let contrast = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) contrast = Math.max(contrast, diff(x, y));
  if (contrast < 60) return null;
  // A tenth of the strongest contrast marks a column as ink, so the antialiased tip of a thin round cap still counts.
  const threshold = contrast / 10;
  let left = -1;
  let right = -1;
  for (let x = x0; x < x1; x++) {
    let ink = false;
    for (let y = y0; y < y1 && !ink; y++) ink = diff(x, y) >= threshold;
    if (ink) { if (left < 0) left = x; right = x + 1; }
  }
  return left < 0 ? null : { left: left / SCALE, right: right / SCALE };
}

/** The button fill: the most common colour in the row 3px below the top edge, between the first and last child. */
function fill(pixels: Pixels, button: Measured): number[] | null {
  const y = 3 * SCALE;
  const counts = new Map<string, number>();
  const from = Math.max(2 * SCALE, Math.floor(Math.min(...button.children.map((child) => child.left)) * SCALE));
  const to = Math.min(pixels.width - 2 * SCALE, Math.ceil(Math.max(...button.children.map((child) => child.right)) * SCALE));
  for (let x = from; x < to; x++) {
    const i = (y * pixels.width + x) * 4;
    const key = `${pixels.data[i]},${pixels.data[i + 1]},${pixels.data[i + 2]}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const top = [...counts.entries()].sort((left, right) => right[1] - left[1])[0];
  return top ? top[0].split(",").map(Number) : null;
}

/**
 * Ink problems for an icon-and-text button. Expected distances assume a usual glyph, whose ink starts GLYPH_INSET of
 * its box in: edge → icon ink = border + icon-side padding + that inset; icon ink → text ink = gap + that inset + the
 * text's own side bearing (text ink minus its box). A narrow glyph without data-glyph-ink, or a margin on the icon or
 * label, moves the ink off those marks.
 */
/** Ink problems, or null when the ink could not be read (the button is covered, or its ink is too faint). */
async function ink(page: Page, button: Measured): Promise<string[] | null> {
  const spec = TEXT[button.size!];
  const target = page.locator(`[data-button-spec="${button.index}"]`);
  // Ink is only readable when nothing (a drawer, a backdrop, a sticky bar) covers the button.
  const saved = await target.getAttribute("style");
  const clear = await target.evaluate((element) => {
    // A picture of the app (the design site's sample screen) is inert, and hit testing skips inert content;
    // lift it while the button is read, so its buttons are checked like the app's.
    element.closest("[inert]")?.setAttribute("data-button-spec-inert", "");
    element.closest("[inert]")?.removeAttribute("inert");
    // The sample screen is also scaled down to fit its frame; read the ink at the app's own size.
    for (let node = element.parentElement; node; node = node.parentElement) {
      const { transform, scale } = getComputedStyle(node);
      const matrix = transform === "none" ? null : new DOMMatrix(transform);
      const scaled = (matrix && (matrix.a !== 1 || matrix.d !== 1)) || (scale !== "none" && scale !== "1");
      if (!scaled) continue;
      node.setAttribute("data-button-spec-transform", JSON.stringify([node.style.transform, node.style.scale]));
      node.style.transform = "none";
      node.style.scale = "none";
    }
    (element as HTMLElement).style.cssText += ";width:max-content!important;justify-content:flex-start!important";
    element.scrollIntoView({ block: "center", inline: "center" });
    return [...element.children].every((child) => {
      const box = child.getBoundingClientRect();
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return !!hit && element.contains(hit);
    });
  });
  const shot = clear ? await target.screenshot({ animations: "disabled", caret: "hide" }) : null;
  await target.evaluate((element, style) => {
    if (style === null) element.removeAttribute("style"); else element.setAttribute("style", style);
    const lifted = element.closest("[data-button-spec-inert]");
    lifted?.setAttribute("inert", "");
    lifted?.removeAttribute("data-button-spec-inert");
    for (const node of document.querySelectorAll<HTMLElement>("[data-button-spec-transform]")) {
      [node.style.transform, node.style.scale] = JSON.parse(node.getAttribute("data-button-spec-transform") ?? '["", ""]') as [string, string];
      node.removeAttribute("data-button-spec-transform");
    }
  }, saved);
  if (!shot) return null;
  const { data, info } = await sharp(shot).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const pixels = { data, width: info.width, height: info.height };
  const background = fill(pixels, button);
  if (!background) return null;
  const width = button.contentWidth;
  // Measured left to right on the screenshot; a right-to-left button is mirrored so the start side reads as x = 0.
  const mirror = <T extends { left: number; right: number }>(box: T): T => button.rtl ? { ...box, left: width - box.right, right: width - box.left } : box;
  const spans = button.children.map((child) => inkSpan(pixels, child, background)).map((span) => span && mirror(span));
  if (spans.every((span) => !span)) return null;
  const children = button.children.map(mirror);
  const problems: string[] = [];
  const inset = spec.icon * GLYPH_INSET;
  const [first, last] = [children[0], children.at(-1)!];
  // A min-width can still leave room beside hugged content; an edge with room is not measured on ink.
  const pinnedStart = first.left - first.marginStart <= button.borderStart + button.paddingStart + 1;
  const pinnedEnd = width - last.right - last.marginEnd <= button.borderStart + button.paddingEnd + 1;
  if (first.tag === "svg" && spans[0] && pinnedStart) {
    const measured = spans[0].left;
    const expected = button.borderStart + spec.iconPx + inset;
    if (off(measured, expected, INK_TOLERANCE)) problems.push(`start edge → icon ink ${fmt(measured)}, expected ${fmt(expected)}`);
  }
  if (last.tag === "svg" && children.length > 1 && spans.at(-1) && pinnedEnd) {
    const measured = width - spans.at(-1)!.right;
    const expected = button.borderStart + spec.iconPx + inset;
    if (off(measured, expected, INK_TOLERANCE)) problems.push(`icon ink → end edge ${fmt(measured)}, expected ${fmt(expected)}`);
  }
  for (let i = 1; i < children.length; i++) {
    const [before, after] = [children[i - 1], children[i]];
    const [a, b] = [spans[i - 1], spans[i]];
    if (!a || !b || (before.tag === "svg") === (after.tag === "svg") || before.auto || after.auto) continue;
    const text = before.tag === "svg" ? after : before;
    const textInk = before.tag === "svg" ? b : a;
    const bearing = before.tag === "svg" ? textInk.left - text.left : text.right - textInk.right;
    const measured = b.left - a.right;
    const expected = spec.gap + inset + bearing;
    if (off(measured, expected, INK_TOLERANCE)) problems.push(`${before.tag === "svg" ? "icon → text" : "text → icon"} ink ${fmt(measured)}, expected ${fmt(expected)} (${spec.gap}px gap)`);
  }
  return problems;
}

async function checkPage(page: Page, where: string, { expectButtons = false } = {}): Promise<string[]> {
  await page.evaluate(() => document.fonts.ready);
  await page.mouse.move(0, 0);
  const { buttons, rows } = await page.evaluate(collect, ALLOWLIST.map((entry) => entry.selector));
  // An app page that renders no buttons failed to load; it would otherwise pass unseen.
  const problems: string[] = expectButtons && !buttons.length ? [`${where}: no buttons rendered`] : [];
  let inked = 0;
  let skipped = 0;
  for (const button of buttons) {
    const found = geometry(button);
    const hasIconAndText = button.kind === "text" && button.size && button.children.some((child) => child.tag === "svg") && button.children.some((child) => child.tag !== "svg");
    if (!found.length && hasIconAndText) {
      const inkProblems = await ink(page, button);
      if (inkProblems) { inked++; found.push(...inkProblems); } else skipped++;
    }
    for (const problem of found) problems.push(`${where} · "${button.label}" (${button.kind === "text" ? `text ${button.size ?? "?"}` : "icon"}): ${problem}`);
  }
  if (skipped) console.log(`${where}: ink skipped on ${skipped} of ${inked + skipped} icon-and-text buttons (covered or low contrast)`);
  // A page whose every ink reading was skipped checked no ink at all.
  if (skipped && !inked) problems.push(`${where}: ink unreadable on every icon-and-text button (${skipped}): covered or low contrast`);
  for (const row of rows) {
    for (const line of row.lines) {
      const heights = [...new Set(line.map((control) => control.height))];
      if (heights.length > 1) problems.push(`${where} · toolbar row "${row.label}": controls differ in height: ${line.map((control) => `"${control.label}" ${control.height}px`).join(", ")}`);
    }
  }
  return problems;
}

const report = (problems: string[]) => expect(problems.length, `${problems.length} button spec problems:\n${problems.join("\n")}\n`).toBe(0);

test.use({ deviceScaleFactor: SCALE, colorScheme: "dark", serviceWorkers: "block", contextOptions: { reducedMotion: "reduce" } });

// Stories, one test per component so workers share them out.
const STORYBOOK = process.env.KEEPALL_STORYBOOK_URL ?? "http://localhost:6040";
const index = JSON.parse(readFileSync("storybook-static/index.json", "utf8")) as { entries: Record<string, { id: string; title: string; name: string; type: string }> };
const byTitle = new Map<string, Array<{ id: string; name: string }>>();
for (const entry of Object.values(index.entries)) {
  if (entry.type !== "story") continue;
  byTitle.set(entry.title, [...(byTitle.get(entry.title) ?? []), entry]);
}

test.describe("stories", () => {
  test.use({ viewport: { width: 1280, height: 900 } });
  for (const [title, stories] of byTitle) {
    test(title, async ({ page }) => {
      const problems: string[] = [];
      for (const story of stories) {
        const where = `story ${title} / ${story.name}`;
        await page.goto(`${STORYBOOK}/iframe.html?id=${story.id}&viewMode=story`);
        await page.locator("#storybook-root > *, body > [data-base-ui-portal], body > [role=dialog], body.sb-show-errordisplay").first()
          .waitFor({ state: "attached", timeout: 15_000 })
          .catch(() => { throw new Error(`${where}: rendered nothing within 15s`); });
        const error = await page.evaluate(() => document.body.classList.contains("sb-show-errordisplay") ? document.querySelector("#error-message")?.textContent?.trim() || "unknown error" : null);
        if (error) throw new Error(`${where}: the story failed to render: ${error}`);
        await page.waitForTimeout(150);
        problems.push(...await checkPage(page, where));
      }
      report(problems);
    });
  }
});

// App routes on invented data, at a desktop and a phone width.
async function settle(page: Page) {
  await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => {});
  // A phone-width library can open on its navigation drawer; close it so the page's own controls are measured.
  const closeDrawer = page.getByRole("button", { name: "Close navigation", exact: true });
  if (await closeDrawer.isVisible()) {
    await closeDrawer.click();
    await closeDrawer.waitFor({ state: "hidden" });
  }
  await page.waitForTimeout(300);
}

const ROUTES = ["/", "/trash", `/items/${SEEDED.note}`, `/items/${SEEDED.link}`, "/review"];
/** A route's seeded content, which must show before it is measured. */
const SHOWS: Record<string, string> = { "/review": "Example agent", [`/items/${SEEDED.note}`]: "Sample note 1", [`/items/${SEEDED.link}`]: "Design article" };

for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
  test.describe(`app at ${viewport.width}px`, () => {
    test.use({ viewport });
    test.beforeEach(async ({ page }) => { await seedLibrary(page); });

    for (const route of ROUTES) {
      test(route, async ({ page }) => {
        await page.goto(route);
        await settle(page);
        // /review must show the seeded suggestion, not its empty state; an item page its item, not a not-found state.
        if (SHOWS[route]) await expect(page.getByText(SHOWS[route]).first()).toBeVisible();
        report(await checkPage(page, `${route} at ${viewport.width}px`, { expectButtons: true }));
      });
    }

    test("settings tabs", async ({ page }) => {
      await page.goto("/settings");
      await settle(page);
      const problems: string[] = [];
      const tabs = page.getByRole("tab");
      expect(await tabs.count(), "Settings shows its tabs").toBeGreaterThanOrEqual(4);
      for (let i = 0; i < await tabs.count(); i++) {
        const tab = tabs.nth(i);
        const name = (await tab.innerText()).trim();
        await tab.click();
        await page.waitForTimeout(300);
        problems.push(...await checkPage(page, `/settings (${name}) at ${viewport.width}px`, { expectButtons: true }));
      }
      report(problems);
    });

    // The PDF viewer toolbar: lg on the item page, md in Quick Preview. Measured once the PDF has loaded, so the
    // controls are enabled and the zoom trigger shows its value.
    test("PDF item page", async ({ page }) => {
      await page.goto(`/items/${SEEDED.pdf}`);
      await settle(page);
      const viewer = page.getByRole("region", { name: "PDF viewer", exact: true });
      await expect(viewer.getByRole("img", { name: "PDF page 1", exact: true })).toBeVisible();
      await expect(viewer.getByRole("combobox", { name: /^PDF zoom:/ })).toBeEnabled();
      report(await checkPage(page, `/items/${SEEDED.pdf} (PDF) at ${viewport.width}px`, { expectButtons: true }));
    });

    test("PDF Quick Preview", async ({ page }) => {
      await page.goto(`/?collection=${SEEDED.collection}`);
      await settle(page);
      await page.locator(`[data-item-id="${SEEDED.pdf}"]`).click({ button: "right", position: { x: 30, y: 35 } });
      await page.getByRole("menuitem", { name: "Preview", exact: true }).click();
      const viewer = page.getByRole("dialog", { name: "Sample PDF", exact: true }).getByRole("region", { name: "PDF viewer", exact: true });
      await expect(viewer.getByRole("img", { name: "PDF page 1", exact: true })).toBeVisible();
      await expect(viewer.getByRole("combobox", { name: /^PDF zoom:/ })).toBeEnabled();
      await page.waitForTimeout(300);
      report(await checkPage(page, `PDF Quick Preview at ${viewport.width}px`, { expectButtons: true }));
    });

    test("unsorted review", async ({ page }) => {
      await page.goto("/?unsorted=1");
      await settle(page);
      await page.getByRole("button", { name: "Review Unsorted", exact: true }).click();
      await page.locator("[data-toolbar-row].library-review-controls").waitFor();
      await page.waitForTimeout(300);
      report(await checkPage(page, `Unsorted review at ${viewport.width}px`, { expectButtons: true }));
    });
  });
}
