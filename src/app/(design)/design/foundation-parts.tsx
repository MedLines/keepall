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

/** One row of a TokenCard's values: an optional label, then one or more lines. `wrap` lets a long list (a font stack) break between words. */
export type TokenValue = { label?: string; value: string | readonly string[]; wrap?: boolean };

/**
 * A token as a card: its specimen on top, out of the accessibility tree, then its name, the token on one
 * mono line, where the app uses it and its values, each value row across the card's full width in the
 * page's sans at text-sm. Lines never break mid-value unless the row asks to wrap. `details` takes a
 * structured block instead, such as a shadow's layers.
 */
export function TokenCard({ name, token, use, values, details, children }: { name: string; token: string; use?: string; values: readonly TokenValue[]; details?: ReactNode; children: ReactNode }) {
  return (
    <li className="flex flex-col overflow-hidden rounded-panel border border-border-control bg-bg-surface">
      <div aria-hidden="true" inert>{children}</div>
      <div className="flex-1 border-t border-border-control px-4 py-3.5">
        <p className="text-sm font-medium">{name}</p>
        <p className="mt-0.5 font-mono text-xs whitespace-nowrap text-text-secondary">{token}</p>
        {use ? <p className="mt-1.5 text-xs text-text-secondary text-pretty">{use}</p> : null}
        {values.length ? (
          <dl className="mt-3 flex flex-col gap-2.5">
            {values.map(({ label, value, wrap }, index) => (
              <div key={label ?? index} className="min-w-0">
                {label ? <dt className="text-xs text-text-secondary">{label}</dt> : null}
                <dd className="text-sm tabular-nums">
                  {(typeof value === "string" ? [value] : value).map((line) => (
                    <span key={line} className={`block ${wrap ? "text-pretty" : "whitespace-nowrap"}`}>{line}</span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
        {details}
      </div>
    </li>
  );
}

/** The grid TokenCards sit in. */
export function TokenGrid({ children, className = "sm:grid-cols-2 xl:grid-cols-3" }: { children: ReactNode; className?: string }) {
  return <ul className={`grid gap-2 sm:gap-3 ${className}`}>{children}</ul>;
}
