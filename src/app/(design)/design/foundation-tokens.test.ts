import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { siteDesignFoundationsMessages as text } from "@/i18n/messages/en/site-design-foundations";
import {
  CORNER_SHAPE_TOKENS, FONT_FAMILIES, FONT_WEIGHTS, MOTION_DELAYS, MOTION_DURATIONS, MOTION_EASINGS, RADIUS_CLASS, RADIUS_TOKENS,
  SHADOW_TOKENS, TRACKING_TOKENS, TYPE_CLASS, TYPE_SCALE, bezierPoints, readAppSource, readShadows, usesToken, readTokenSources, resolveValue, supportsBlock, readTokens, remToPx, tokenValue,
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
  expect(shadows.inspect.light.split("oklch").length).toBe(3);
  expect(shadows.panel.light).toBe(shadows.panel.dark);
});

test("reads the standard easing curve", () => {
  expect(bezierPoints(tokenValue(sources, "ease", "standard"))).toEqual([0.2, 0, 0, 1]);
  expect(remToPx("0.8125rem")).toBe(13);
});

test("the type scale lists exactly the size classes the interface uses", () => {
  const files = ["src/app", "src/components"]
    .flatMap((dir) => readdirSync(dir, { recursive: true, encoding: "utf8" }).map((file) => join(dir, file)))
    .filter((file) => /\.tsx?$/.test(file) && !file.includes("(design)") && !/\.(stories|test)\.tsx?$/.test(file));
  const used = new Set<string>();
  for (const file of files) {
    for (const match of readFileSync(file, "utf8").matchAll(/(?<![\w-])(?:[a-z0-9-]+:)*text-(2xs|meta|xs|compact|sm|md|base|lg|xl|heading|display|[2-9]xl)(?![\w-])/g)) used.add(match[1]);
  }
  expect([...used].sort()).toEqual(sorted(TYPE_SCALE));
});

test("parsers skip comments and follow nested var() chains", () => {
  const css = "/* --radius-ghost: 1rem; */ :root { --a: light-dark(var(--b), var(--c)); --b: oklch(0 0 0); --c: var(--d); --d: oklch(1 0 0); --shadow-x: 0 1px 2px var(--a); }";
  expect(readTokens(css, "radius")).toEqual([]);
  expect(resolveValue(css, "var(--a)", "dark")).toBe("oklch(1 0 0)");
  expect(readShadows(css)[0]).toMatchObject({ light: "0 1px 2px oklch(0 0 0)", dark: "0 1px 2px oklch(1 0 0)" });
  expect(supportsBlock("@supports (x: y) { :root { --radius-card: 4rem; } } .a { --radius-card: 9rem; }", "(x: y)")).toContain("4rem");
});

test("a token's role is \"not used\" exactly when the app does not use it", () => {
  const source = readAppSource();
  for (const name of RADIUS_TOKENS) {
    const used = usesToken(source, "rounded", name) || usesToken(source, "radius", name);
    expect((text.radius.uses[name] as string) === text.notUsedYet, name).toBe(!used);
  }
  for (const name of SHADOW_TOKENS) {
    expect((text.shadows.uses[name] as string) === text.notUsedYet, name).toBe(!usesToken(source, "shadow", name));
  }
});
