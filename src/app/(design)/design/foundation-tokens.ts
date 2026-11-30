import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readable, splitArguments } from "./colors/color-roles";

/**
 * The radius, shadow, motion and type tokens the foundation pages show. Values come from
 * src/app/styles/tokens.css (and Tailwind's own theme.css for the scale steps Keepall takes from
 * Tailwind) at build time, so the pages cannot drift; foundation-tokens.test.ts fails when tokens.css
 * gains a token these lists leave out.
 */

export const RADIUS_TOKENS = ["control-xs", "control-sm", "control-md", "control-lg", "control-xl", "input", "panel", "library-panel", "card"] as const;
export type RadiusToken = (typeof RADIUS_TOKENS)[number];
/** Written out whole so Tailwind generates each class. */
export const RADIUS_CLASS: Record<RadiusToken, string> = {
  "control-xs": "rounded-control-xs",
  "control-sm": "rounded-control-sm",
  "control-md": "rounded-control-md",
  "control-lg": "rounded-control-lg",
  "control-xl": "rounded-control-xl",
  input: "rounded-input",
  panel: "rounded-panel",
  "library-panel": "rounded-library-panel",
  card: "rounded-card",
};

export const CORNER_SHAPE_TOKENS = ["control", "panel"] as const;

export const SHADOW_TOKENS = ["edge", "thumbnail-edge", "card", "action-primary", "action-primary-hover", "panel", "menu", "inspect", "image"] as const;
export type ShadowToken = (typeof SHADOW_TOKENS)[number];

export const MOTION_DURATIONS = ["quick", "glide", "flourish"] as const;
export const MOTION_DELAYS = ["placeholder"] as const;
export const MOTION_EASINGS = ["standard"] as const;

export const TYPE_SCALE = ["2xs", "meta", "xs", "compact", "sm", "md", "base", "xl", "heading", "2xl", "display"] as const;
export type TypeStep = (typeof TYPE_SCALE)[number];
export const TYPE_CLASS: Record<TypeStep, string> = {
  "2xs": "text-2xs",
  meta: "text-meta",
  xs: "text-xs",
  compact: "text-compact",
  sm: "text-sm",
  md: "text-md",
  base: "text-base",
  xl: "text-xl",
  heading: "text-heading",
  "2xl": "text-2xl",
  display: "text-display",
};

export const FONT_WEIGHTS = ["normal", "medium", "semibold"] as const;
export type FontWeight = (typeof FONT_WEIGHTS)[number];
export const WEIGHT_CLASS: Record<FontWeight, string> = { normal: "font-normal", medium: "font-medium", semibold: "font-semibold" };

export const TRACKING_TOKENS = ["heading", "eyebrow"] as const;
export const FONT_FAMILIES = ["sans", "mono"] as const;

export type Token = { name: string; value: string };

/** Every `--<prefix>-<name>: value;` declaration, first one wins, whitespace collapsed. Sub-properties such as `--text-xs--line-height` are left out. */
export function readTokens(css: string, prefix: string): Token[] {
  const seen = new Map<string, string>();
  for (const match of css.matchAll(new RegExp(`(?<![\\w-])--${prefix}-([a-z0-9-]+):\\s*([^;]+);`, "g"))) {
    const [, name, value] = match;
    if (name.includes("--") || seen.has(name)) continue;
    seen.set(name, value.replace(/\s+/g, " ").trim());
  }
  return [...seen].map(([name, value]) => ({ name, value }));
}

/** A rem length in pixels at the 16px root ("0.625rem" is 10), or null for anything else. */
export function remToPx(value: string): number | null {
  const match = /^(\d*\.?\d+)rem$/.exec(value);
  return match ? Math.round(Number(match[1]) * 16 * 100) / 100 : null;
}

export type ThemedShadow = { name: string; light: string; dark: string; lightLabel: string; darkLabel: string };

/** Each `--shadow-*` with its `var(--theme-shadow-*)` colours resolved for the light and the dark theme. */
export function readShadows(css: string): ThemedShadow[] {
  const colours = new Map(readTokens(css, "theme-shadow").map(({ name, value }) => {
    const pair = /^light-dark\((.*)\)$/.exec(value);
    const [light, dark] = pair ? splitArguments(pair[1]) : [value, value];
    return [name, { light, dark }];
  }));
  const resolve = (value: string, theme: "light" | "dark") =>
    value.replace(/var\(--theme-shadow-([a-z0-9-]+)\)/g, (whole, name: string) => colours.get(name)?.[theme] ?? whole);
  return readTokens(css, "shadow").map(({ name, value }) => {
    const light = resolve(value, "light");
    const dark = resolve(value, "dark");
    const label = (layers: string) => splitArguments(layers).map(readable).join(", ");
    return { name, light, dark, lightLabel: label(light), darkLabel: label(dark) };
  });
}

/** `cubic-bezier(a, b, c, d)` as its four numbers, or null. */
export function bezierPoints(value: string): [number, number, number, number] | null {
  const match = /^cubic-bezier\(([^)]*)\)$/.exec(value);
  if (!match) return null;
  const points = match[1].split(",").map(Number);
  return points.length === 4 && points.every(Number.isFinite) ? (points as [number, number, number, number]) : null;
}

/** tokens.css and Tailwind's theme.css, read at build time. */
export function readTokenSources(): { tokens: string; tailwind: string } {
  return {
    tokens: readFileSync(join(process.cwd(), "src/app/styles/tokens.css"), "utf8"),
    tailwind: readFileSync(join(process.cwd(), "node_modules/tailwindcss/theme.css"), "utf8"),
  };
}

/** A token from tokens.css, falling back to Tailwind's theme for the steps Keepall takes from it. */
export function tokenValue(sources: { tokens: string; tailwind: string }, prefix: string, name: string): string {
  return readTokens(sources.tokens, prefix).find((token) => token.name === name)?.value
    ?? readTokens(sources.tailwind, prefix).find((token) => token.name === name)?.value
    ?? "";
}
