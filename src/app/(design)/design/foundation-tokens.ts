import { readdirSync, readFileSync } from "node:fs";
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

export const SHADOW_TOKENS = ["thumbnail-edge", "card", "action-primary", "action-primary-hover", "panel", "menu", "inspect"] as const;
export type ShadowToken = (typeof SHADOW_TOKENS)[number];

export const MOTION_DURATIONS = ["quick", "glide", "flourish"] as const;
export const MOTION_DELAYS = ["placeholder"] as const;
export const MOTION_EASINGS = ["standard", "drawer", "logo"] as const;

/** Every size the interface uses, smallest first; foundation-tokens.test.ts greps src for the size classes so a new one cannot go unlisted. */
export const TYPE_SCALE = ["2xs", "meta", "xs", "compact", "sm", "md", "base", "lg", "xl", "heading", "2xl", "display", "3xl", "4xl", "5xl"] as const;
export type TypeStep = (typeof TYPE_SCALE)[number];
export const TYPE_CLASS: Record<TypeStep, string> = {
  "2xs": "text-2xs",
  meta: "text-meta",
  xs: "text-xs",
  compact: "text-compact",
  sm: "text-sm",
  md: "text-md",
  base: "text-base",
  lg: "text-lg",
  xl: "text-xl",
  heading: "text-heading",
  "2xl": "text-2xl",
  display: "text-display",
  "3xl": "text-3xl",
  "4xl": "text-4xl",
  "5xl": "text-5xl",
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
  for (const match of stripComments(css).matchAll(new RegExp(`(?<![\\w-])--${prefix}-([a-z0-9-]+):\\s*([^;]+);`, "g"))) {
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

/** The CSS with its comments removed. */
export function stripComments(css: string): string {
  return css.replace(/\/\*[^]*?\*\//g, "");
}

/** The body of the first `@supports <condition> { … }` block, matched brace for brace, or "". */
export function supportsBlock(css: string, condition: string): string {
  const source = stripComments(css);
  const start = source.indexOf(`@supports ${condition}`);
  if (start < 0) return "";
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let index = open; index < source.length; index++) {
    if (source[index] === "{") depth++;
    else if (source[index] === "}" && --depth === 0) return source.slice(open + 1, index);
  }
  return "";
}

/** Replaces each `light-dark(a, b)` with the theme's side, innermost parentheses included. */
function pickTheme(value: string, theme: "light" | "dark"): string {
  let result = value;
  for (let start = result.indexOf("light-dark("); start >= 0; start = result.indexOf("light-dark(")) {
    let depth = 0;
    let end = start + "light-dark".length;
    for (; end < result.length; end++) {
      if (result[end] === "(") depth++;
      else if (result[end] === ")" && --depth === 0) break;
    }
    const [light, dark] = splitArguments(result.slice(start + "light-dark(".length, end));
    result = result.slice(0, start) + (theme === "light" ? light : dark) + result.slice(end + 1);
  }
  return result;
}

/** A value with every `var(--name)` it reaches resolved from the custom properties in `css`, for one theme. */
export function resolveValue(css: string, value: string, theme: "light" | "dark"): string {
  const properties = new Map<string, string>();
  for (const match of stripComments(css).matchAll(/(?<![\w-])--([a-z0-9-]+):\s*([^;]+);/g)) {
    if (!properties.has(match[1])) properties.set(match[1], match[2].replace(/\s+/g, " ").trim());
  }
  let result = pickTheme(value, theme);
  for (let pass = 0; pass < 10 && /var\(--[a-z0-9-]+\)/.test(result); pass++) {
    result = pickTheme(result.replace(/var\(--([a-z0-9-]+)\)/g, (whole, name: string) => properties.get(name) ?? whole), theme);
  }
  return result;
}

export type ThemedShadow = { name: string; light: string; dark: string; lightLabel: string; darkLabel: string };

/** Each `--shadow-*` with every colour it reaches resolved for the light and the dark theme. */
export function readShadows(css: string): ThemedShadow[] {
  return readTokens(css, "shadow").map(({ name, value }) => {
    const light = resolveValue(css, value, "light");
    const dark = resolveValue(css, value, "dark");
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

/**
 * The app's own source, for checking where a token or part is used: every .ts, .tsx and .css file in
 * src/app and src/components, leaving out the design site, stories, tests and the token definitions.
 */
export function readAppSource(exclude: readonly string[] = []): string {
  return ["src/app", "src/components"]
    .flatMap((dir) => readdirSync(join(process.cwd(), dir), { recursive: true, encoding: "utf8" }).map((file) => join(dir, file)))
    .filter((file) => /\.(tsx?|css)$/.test(file) && !file.includes("(design)") && !/\.(stories|test)\.tsx?$/.test(file) && !file.endsWith("tokens.css") && !exclude.some((path) => file.endsWith(path)))
    .map((file) => readFileSync(join(process.cwd(), file), "utf8"))
    .join("\n");
}

/** Whether the app source uses a token through its utility (`shadow-card`) or its variable (`--shadow-card`). */
export function usesToken(source: string, prefix: string, name: string): boolean {
  return new RegExp(`(?<![\\w-])(?:--)?${prefix}-${name}(?![\\w-])`).test(source);
}

export type ShadowLayer = { x: number; y: number; blur: number; spread: number; color: string };

/** A box-shadow value as its layers, lengths in px. */
export function shadowLayers(value: string): ShadowLayer[] {
  return splitArguments(value).map((layer) => {
    const color = /(oklch|rgba?|#)[^]*$/.exec(layer)?.[0] ?? "";
    const [x = 0, y = 0, blur = 0, spread = 0] = layer.slice(0, layer.length - color.length).trim().split(/\s+/).map((length) => parseFloat(length) || 0);
    return { x, y, blur, spread, color: color.trim() };
  });
}

/** A shadow colour as people read it: black or white with its opacity as a whole percentage, or the colour as written. */
export function shadowInk(color: string): { ink: "black" | "white" | "other"; percent: number } {
  const match = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+))?\s*\)$/.exec(color);
  if (!match || Number(match[2]) !== 0 || !["0", "1"].includes(String(Number(match[1])))) return { ink: "other", percent: 100 };
  return { ink: Number(match[1]) === 0 ? "black" : "white", percent: Math.round(Number(match[4] ?? 1) * 100) };
}
