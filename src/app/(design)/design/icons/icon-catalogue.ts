/**
 * What the icons page says about src/components/ui/primitives/icons.tsx, read from its source at build time: the
 * exported icons, which of them mirror in right-to-left layouts, and the size and stroke every glyph
 * renders at. icon-catalogue.test.ts holds the list to the module's real exports.
 */

export type IconEntry = { name: string; mirrors: boolean };

/** Icons that are not glyphs for the grid: the brand mark has its own page. */
export const ICONS_LEFT_OUT = ["LogoIcon"];

/** Each exported `…Icon` function in source order, with whether it mirrors (`directional`, or an `rtl:` class of its own). */
export function readIconCatalogue(source: string): IconEntry[] {
  const lines = source.split("\n");
  const entries: IconEntry[] = [];
  lines.forEach((line, index) => {
    const match = /^export function (\w+Icon)\b/.exec(line);
    if (!match || ICONS_LEFT_OUT.includes(match[1])) return;
    // A one-line icon ends on its own line; a longer one at the next line that closes a top-level block.
    const end = line.trimEnd().endsWith("}") ? index : lines.findIndex((next, at) => at > index && next.startsWith("}"));
    const body = lines.slice(index, end + 1).join("\n");
    entries.push({ name: match[1], mirrors: /\bdirectional\b(?!\s*=)|\brtl:/.test(body) });
  });
  return entries;
}

/** The glyph size and stroke ShellIcon renders every icon at. */
export function readIconMetrics(source: string): { size: number; stroke: number } {
  const shell = /function ShellIcon\([^)]*strokeWidth = ([\d.]+)[^)]*\)[^]*?size=\{(\d+)\}/.exec(source);
  return { size: Number(shell?.[2] ?? 0), stroke: Number(shell?.[1] ?? 0) };
}
