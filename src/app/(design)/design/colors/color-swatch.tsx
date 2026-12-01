import type { CSSProperties } from "react";
import { swatchKind, type ColorRole } from "./color-roles";

/** The surface a text role is drawn on, when it is not the plain surface. */
const TEXT_BACKDROP: Record<string, string> = {
  "text-button-secondary": "bg-button-secondary",
  "text-on-action": "action-primary",
  "text-on-media": "bg-media",
  "text-search-match": "bg-search-match",
  "text-note-highlight": "bg-note-highlight",
  "text-diff-added": "bg-diff-added",
  "text-diff-removed": "bg-diff-removed",
  "text-on-paper": "bg-paper",
  "text-toast": "bg-toast",
};

type Palette = ReadonlyMap<string, ColorRole>;

/**
 * One theme's half of a swatch. Each colour arrives as that theme's own value from tokens.css, in custom
 * properties: the roles' light-dark() pairs resolve on :root, so a color-scheme switch here would not reach them.
 */
function SwatchHalf({ role, theme, palette, sample }: { role: string; theme: "light" | "dark"; palette: Palette; sample: string }) {
  const kind = swatchKind(role);
  const value = (name: string) => {
    const entry = palette.get(name);
    return entry ? (theme === "light" ? entry.lightValue : entry.darkValue) : "transparent";
  };
  const colors = {
    "--swatch": value(role),
    "--swatch-ground": value("bg-canvas"),
    "--swatch-surface": value(kind === "text" ? TEXT_BACKDROP[role] ?? "bg-surface" : "bg-surface"),
    "--swatch-line": value("border-control"),
  } as CSSProperties;
  return (
    // Inline style: runtime values only, each theme's colours for this role as read from tokens.css. Custom properties pass
    // shadcn/no-inline-styles outright, so a disable comment here would be reported as unused.
    <div className="relative grid h-20 place-items-center sm:h-24 bg-(--swatch-ground)" style={colors}>
      {kind === "fill" ? <span className="absolute inset-2 sm:inset-3 rounded-control-md border border-(--swatch-line) bg-(--swatch)" /> : null}
      {kind === "border" ? <span className="absolute inset-2 sm:inset-3 rounded-control-md border border-(--swatch) bg-(--swatch-surface)" /> : null}
      {kind === "text" ? (
        <span className="absolute inset-2 sm:inset-3 grid place-items-center rounded-control-md border border-(--swatch-line) bg-(--swatch-surface) text-2xl font-semibold text-(--swatch)">{sample}</span>
      ) : null}
    </div>
  );
}

/**
 * A colour role as a card: the light theme beside the dark one, its human name, the token and each
 * theme's value. Values are read from tokens.css by the page, so the card cannot drift.
 */
export function ColorSwatch({ role, name, palette, labels }: { role: ColorRole; name: string; palette: Palette; labels: { light: string; dark: string; sample: string } }) {
  return (
    <li className="@container overflow-hidden rounded-panel border border-border-control bg-bg-surface">
      <div aria-hidden="true" className="grid grid-cols-2">
        <SwatchHalf role={role.name} theme="light" palette={palette} sample={labels.sample} />
        <SwatchHalf role={role.name} theme="dark" palette={palette} sample={labels.sample} />
      </div>
      <div className="border-t border-border-control px-3 py-3 sm:px-4">
        <p className="text-sm font-medium wrap-anywhere">{name}</p>
        <p className="mt-0.5 font-mono text-xs text-text-secondary wrap-anywhere">{role.name}</p>
        <dl className="mt-2 grid gap-2 font-mono text-xs text-text-secondary @min-[13rem]:grid-cols-2">
          <div className="min-w-0"><dt className="font-sans">{labels.light}</dt><dd className="wrap-anywhere">{role.light}</dd></div>
          <div className="min-w-0"><dt className="font-sans">{labels.dark}</dt><dd className="wrap-anywhere">{role.dark}</dd></div>
        </dl>
      </div>
    </li>
  );
}
