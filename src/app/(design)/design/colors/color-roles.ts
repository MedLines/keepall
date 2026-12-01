/**
 * The colour roles the design site shows, grouped. The values come from src/app/styles/tokens.css at
 * build time (readColorRoles), so the page cannot drift from the tokens; color-roles.test.ts fails when
 * a role in tokens.css is missing from these groups.
 */

export const COLOR_GROUPS = {
  surfaces: ["bg-shell", "bg-canvas", "bg-surface", "bg-card", "bg-control", "bg-reading", "bg-raised", "bg-selected", "bg-active", "bg-button-secondary"],
  text: ["text-primary", "text-secondary", "text-card-meta", "text-button-secondary", "text-on-action", "text-on-media"],
  borders: ["border-subtle", "border-edge", "border-control", "border-button-secondary", "border-focus", "border-selected", "border-active"],
  actions: ["action-primary", "action-primary-hover"],
  status: ["text-danger", "bg-danger", "border-danger", "text-warning", "bg-warning", "border-warning"],
  highlights: ["bg-search-match", "text-search-match", "bg-note-highlight", "text-note-highlight", "bg-diff-added", "text-diff-added", "bg-diff-removed", "text-diff-removed"],
  items: ["item-note", "item-link", "item-image", "item-video", "item-pdf", "item-text", "item-markdown", "item-note-on-media", "item-link-on-media", "item-image-on-media", "item-video-on-media", "item-pdf-on-media", "item-text-on-media", "item-markdown-on-media"],
  media: ["bg-media", "bg-image-viewer", "bg-media-chrome", "bg-media-chrome-hover", "border-media", "border-media-chrome", "bg-overlay", "bg-scrim", "bg-image-backdrop", "bg-image-backdrop-zoomed"],
  tints: ["bg-scrollbar-thumb", "bg-scrollbar-thumb-hover", "bg-scrollbar-thumb-active", "bg-sidebar-rule", "bg-sidebar-rule-focus"],
  fixed: ["bg-paper", "text-on-paper", "bg-toast", "border-toast", "text-toast"],
} as const;

export type ColorGroup = keyof typeof COLOR_GROUPS;
export type ColorRoleName = (typeof COLOR_GROUPS)[ColorGroup][number];

/** How a swatch draws its role: as a fill, as text on the surface, or as a hairline. */
export function swatchKind(role: string): "fill" | "text" | "border" {
  if (role.startsWith("text-")) return "text";
  if (role.startsWith("border-")) return "border";
  return "fill";
}

/**
 * A role's value in each theme: `light` and `dark` are short labels for the page, `lightValue` and
 * `darkValue` the CSS the swatch paints with. A swatch can't just switch color-scheme around the role:
 * the browser resolves light-dark() where tokens.css declares it, on :root.
 */
export type ColorRole = { name: string; light: string; dark: string; lightValue: string; darkValue: string };

/** Splits `a, b` at commas outside parentheses. */
export function splitArguments(value: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < value.length; index++) {
    const char = value[index];
    if (char === "(") depth++;
    else if (char === ")") depth--;
    else if (char === "," && depth === 0) {
      parts.push(value.slice(start, index).trim());
      start = index + 1;
    }
  }
  parts.push(value.slice(start).trim());
  return parts;
}

/** A readable value: var(--neutral-800) is "neutral-800", var(--theme-item-pdf-on-media) is "item-pdf-on-media", long decimals are cut to three places. */
export function readable(value: string): string {
  const reference = /^var\(--(?:theme-)?([a-z0-9-]+)\)$/.exec(value);
  if (reference) return reference[1];
  return value.replace(/(\d+\.\d{3})\d+/g, "$1").replace(/(\.\d*?)0+(?=[\s)/])/g, "$1").replace(/\.(?=[\s)/])/g, "");
}

/** Every `--color-<role>: var(--theme-<role>)` in tokens.css, with its light and dark values. */
export function readColorRoles(css: string): ColorRole[] {
  const themeValues = new Map<string, string>();
  for (const match of css.matchAll(/--theme-([a-z0-9-]+):\s*([^;]+);/g)) {
    if (!themeValues.has(match[1])) themeValues.set(match[1], match[2].trim());
  }
  return [...css.matchAll(/--color-([a-z0-9-]+):\s*var\(--theme-([a-z0-9-]+)\);/g)].map(([, name, theme]) => {
    const value = themeValues.get(theme) ?? "";
    const pair = /^light-dark\((.*)\)$/.exec(value);
    const [light, dark] = pair ? splitArguments(pair[1]) : [value, value];
    return { name, light: readable(light), dark: readable(dark), lightValue: light, darkValue: dark };
  });
}
