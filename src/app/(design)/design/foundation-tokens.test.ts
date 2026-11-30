import { expect, test } from "vitest";
import {
  CORNER_SHAPE_TOKENS, FONT_FAMILIES, FONT_WEIGHTS, MOTION_DELAYS, MOTION_DURATIONS, MOTION_EASINGS, RADIUS_CLASS, RADIUS_TOKENS,
  SHADOW_TOKENS, TRACKING_TOKENS, TYPE_CLASS, TYPE_SCALE, bezierPoints, readShadows, readTokenSources, readTokens, remToPx, tokenValue,
} from "./foundation-tokens";

const sources = readTokenSources();
const names = (prefix: string) => readTokens(sources.tokens, prefix).map((token) => token.name).sort();
const sorted = (list: readonly string[]) => [...list].sort();

test("every radius, corner shape and shadow token in tokens.css is listed", () => {
  expect(sorted(RADIUS_TOKENS)).toEqual(names("radius"));
  expect(sorted(CORNER_SHAPE_TOKENS)).toEqual(names("corner-shape"));
  expect(sorted(SHADOW_TOKENS)).toEqual(names("shadow"));
  expect(Object.keys(RADIUS_CLASS).sort()).toEqual(sorted(RADIUS_TOKENS));
});

test("every motion and tracking token in tokens.css is listed", () => {
  expect(sorted(MOTION_DURATIONS)).toEqual(names("motion"));
  expect(sorted(MOTION_DELAYS)).toEqual(names("delay"));
  expect(sorted(MOTION_EASINGS)).toEqual(names("ease"));
  expect(sorted(TRACKING_TOKENS)).toEqual(names("tracking"));
});

test("the type scale lists every size tokens.css adds and resolves each step", () => {
  for (const name of names("text")) expect(TYPE_SCALE).toContain(name);
  for (const step of TYPE_SCALE) expect(remToPx(tokenValue(sources, "text", step))).toBeGreaterThan(0);
  const px = TYPE_SCALE.map((step) => remToPx(tokenValue(sources, "text", step)) ?? 0);
  expect(px).toEqual([...px].sort((a, b) => a - b));
  expect(Object.keys(TYPE_CLASS).sort()).toEqual(sorted(TYPE_SCALE));
  for (const weight of FONT_WEIGHTS) expect(tokenValue(sources, "font-weight", weight)).toMatch(/^\d00$/);
  for (const family of FONT_FAMILIES) expect(tokenValue(sources, "font", family)).not.toBe("");
});

test("shadows resolve their colours per theme", () => {
  const shadows = Object.fromEntries(readShadows(sources.tokens).map((shadow) => [shadow.name, shadow]));
  expect(shadows.menu.light).toBe("0 4px 16px oklch(0 0 0 / 0.058823529)");
  expect(shadows.menu.dark).toBe("0 4px 16px oklch(0 0 0 / 0.250980392)");
  expect(shadows.menu.darkLabel).toBe("0 4px 16px oklch(0 0 0 / 0.25)");
  expect(shadows.image.light.split("oklch").length).toBe(4);
  expect(shadows.panel.light).toBe(shadows.panel.dark);
});

test("reads the standard easing curve", () => {
  expect(bezierPoints(tokenValue(sources, "ease", "standard"))).toEqual([0.2, 0, 0, 1]);
  expect(remToPx("0.8125rem")).toBe(13);
});
