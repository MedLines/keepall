import type { CSSProperties, ReactNode } from "react";
import type { ColorRole } from "./colors/color-roles";

export type Palette = ReadonlyMap<string, ColorRole>;
export type Theme = "light" | "dark";

/** The roles a stage paints with, as `--stage-*` custom properties. */
const STAGE_ROLES = { ground: "bg-canvas", surface: "bg-surface", ink: "text-primary", muted: "text-secondary", line: "border-control" } as const;

/**
 * A patch of one theme on a page in either theme: the canvas, with that theme's surface, ink and hairline
 * in `--stage-ground`, `--stage-surface`, `--stage-ink`, `--stage-muted` and `--stage-line` for its
 * children. The values arrive from tokens.css, as on the colour swatches: the roles' light-dark() pairs
 * resolve on :root, so a local color-scheme would not reach them. `vars` adds more custom properties.
 */
export function ThemeStage({ theme, palette, vars = {}, className = "", children }: { theme: Theme; palette: Palette; vars?: Record<string, string>; className?: string; children: ReactNode }) {
  const style = { ...vars } as Record<string, string>;
  for (const [key, role] of Object.entries(STAGE_ROLES)) {
    const entry = palette.get(role);
    style[`--stage-${key}`] = entry ? (theme === "light" ? entry.lightValue : entry.darkValue) : "transparent";
  }
  return (
    // eslint-disable-next-line shadcn/no-inline-styles -- runtime custom properties only: this theme's roles as read from tokens.css.
    <div className={`bg-(--stage-ground) text-(--stage-ink) ${className}`} style={style as CSSProperties}>
      {children}
    </div>
  );
}

/**
 * A token as a card: its specimen on top, out of the accessibility tree, then its name, the token,
 * where the app uses it and its values. The values come from tokens.css through the page.
 */
export function TokenCard({ name, token, use, values, children }: { name: string; token: string; use?: string; values: readonly { label?: string; value: string }[]; children: ReactNode }) {
  return (
    <li className="flex flex-col overflow-hidden rounded-panel border border-border-control bg-bg-surface">
      <div aria-hidden="true" inert>{children}</div>
      <div className="flex-1 border-t border-border-control px-3 py-3 sm:px-4">
        <p className="text-sm font-medium wrap-anywhere">{name}</p>
        <p className="mt-0.5 font-mono text-xs text-text-secondary wrap-anywhere">{token}</p>
        {use ? <p className="mt-1.5 text-xs text-text-secondary text-pretty">{use}</p> : null}
        {values.length ? <dl className={`mt-2 grid gap-2 font-mono text-2xs text-text-secondary ${values.length > 1 ? "grid-cols-2" : ""}`}>
          {values.map(({ label, value }, index) => (
            <div key={label ?? index} className="min-w-0">
              {label ? <dt className="font-sans">{label}</dt> : null}
              <dd className="wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl> : null}
      </div>
    </li>
  );
}

/** The grid TokenCards sit in. */
export function TokenGrid({ children, className = "grid-cols-2 xl:grid-cols-3" }: { children: ReactNode; className?: string }) {
  return <ul className={`grid gap-2 sm:gap-3 ${className}`}>{children}</ul>;
}
