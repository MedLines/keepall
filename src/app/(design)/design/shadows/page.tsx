import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { getTranslations } from "@/i18n/server";
import { readColorRoles } from "../colors/color-roles";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignSection } from "../design-section";
import { ThemeStage, TokenGrid, type Palette, type Theme } from "../foundation-parts";
import { SHADOW_TOKENS, readAppSource, readShadows, shadowInk, shadowLayers, usesToken, type ShadowLayer } from "../foundation-tokens";

export function generateMetadata(): Metadata {
  return designMetadata("shadows", getTranslations("en", "SiteDesign")("shadows.lede"));
}

const THEMES: readonly Theme[] = ["light", "dark"];

const sameGeometry = (a: readonly ShadowLayer[], b: readonly ShadowLayer[]) =>
  a.length === b.length && a.every((layer, index) => ["x", "y", "blur", "spread"].every((key) => layer[key as "x"] === b[index][key as "x"]));

/** One theme's layer geometry as a small table: Layer only for several layers, X only when a layer uses it. */
function GeometryTable({ layers }: { layers: readonly ShadowLayer[] }) {
  const t = getTranslations("en", "SiteDesign");
  const several = layers.length > 1;
  const showX = layers.some((layer) => layer.x !== 0);
  const px = (value: number) => t("shadows.spec.px", { value: String(value) });
  const head = "pb-2 text-xs font-medium whitespace-nowrap text-text-secondary";
  const cell = "py-2 text-sm tabular-nums whitespace-nowrap";
  const columns = [showX ? "x" : null, "y", "blur", "spread"].filter((key) => key !== null) as ("x" | "y" | "blur" | "spread")[];
  return (
    <table className="w-full border-collapse">
      <thead>
        <tr className="border-b border-border-control">
          {several ? <th scope="col" className={`${head} text-start`}>{t("shadows.spec.layer")}</th> : null}
          {columns.map((key) => <th key={key} scope="col" className={`${head} ps-4 text-end`}>{t(`shadows.spec.${key}`)}</th>)}
        </tr>
      </thead>
      <tbody>
        {layers.map((layer, index) => (
          <tr key={index} className="border-b border-border-control last:border-b-0">
            {several ? <th scope="row" className={`${cell} text-start font-normal text-text-secondary`}>{index + 1}</th> : null}
            {columns.map((key) => <td key={key} className={`${cell} ps-4 text-end`}>{px(layer[key])}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * One theme's layer colours on that theme's surface: per layer, a tile casting exactly that layer, then its
 * name ("Black 6%"), in the geometry table's order. With no theme (both themes share the colours) it sits on
 * the card's own surface.
 */
function ColorCell({ layers, theme, palette, label, numbered }: { layers: readonly ShadowLayer[]; theme: Theme | null; palette: Palette; label: string; numbered: boolean }) {
  const t = getTranslations("en", "SiteDesign");
  const frame = (children: ReactNode) => theme
    ? <ThemeStage theme={theme} palette={palette} className="flex flex-col gap-3 px-5 py-4">{children}</ThemeStage>
    : <div className="flex flex-col gap-3 px-5 py-4 [--stage-muted:var(--color-text-secondary)] [--stage-surface:var(--color-bg-surface)]">{children}</div>;
  return frame(
    <>
      <p className="text-xs text-(--stage-muted)">{label}</p>
      <ul className="flex flex-col gap-3">
        {layers.map((layer, index) => {
          const { ink, percent } = shadowInk(layer.color);
          const name = ink === "other" ? layer.color : t(`shadows.layer.${ink}`, { percent: String(percent) });
          const cast = `${layer.x}px ${layer.y}px ${layer.blur}px ${layer.spread}px ${layer.color}`;
          return (
            <li key={index} className="flex items-center gap-3 text-sm tabular-nums whitespace-nowrap">
              {numbered ? <span className="w-3 text-xs text-(--stage-muted)">{index + 1}</span> : null}
              {/* Inline style: a runtime value, this one layer as read from tokens.css. Custom properties pass shadcn/no-inline-styles outright. */}
              <span aria-hidden="true" className="size-6 shrink-0 rounded-control-xs bg-(--stage-surface) shadow-(--cast)" style={{ "--cast": cast } as CSSProperties} />
              <span>{name}</span>
            </li>
          );
        })}
      </ul>
    </>,
  );
}

export default function ShadowsPage() {
  const t = getTranslations("en", "SiteDesign");
  const css = readFileSync(join(process.cwd(), "src/app/styles/tokens.css"), "utf8");
  const palette = new Map(readColorRoles(css).map((role) => [role.name, role]));
  const shadows = new Map(readShadows(css).map((shadow) => [shadow.name, shadow]));
  const source = readAppSource();

  return (
    <DesignShell slug="shadows" title={t("pages.shadows")} lede={t("shadows.lede")}>
      <DesignSection id="elevation" title={t("shadows.sections.elevation.title")} description={t("shadows.sections.elevation.description")}>
        <TokenGrid className="sm:grid-cols-2">
          {SHADOW_TOKENS.map((name) => {
            const shadow = shadows.get(name);
            if (!shadow) return null;
            const layers = { light: shadowLayers(shadow.light), dark: shadowLayers(shadow.dark) };
            const geometryShared = sameGeometry(layers.light, layers.dark);
            const colorsShared = layers.light.every((layer, index) => layer.color === layers.dark[index]?.color);
            const numbered = layers.light.length > 1;
            return (
              <li key={name} className="flex flex-col overflow-hidden rounded-panel border border-border-control bg-bg-surface">
                <div aria-hidden="true" inert className="grid grid-cols-2 overflow-hidden">
                  {THEMES.map((theme) => (
                    <ThemeStage key={theme} theme={theme} palette={palette} vars={{ "--specimen-shadow": shadow[theme] }} className="grid h-36 place-items-center p-8">
                      <span className="size-full rounded-control-xl bg-(--stage-surface) shadow-(--specimen-shadow)" />
                    </ThemeStage>
                  ))}
                </div>

                <div className="border-t border-border-control px-5 pt-4 pb-3">
                  <p className="mb-2 text-xs font-medium text-text-secondary">{t("shadows.spec.geometry")}</p>
                  {geometryShared ? <GeometryTable layers={layers.light} /> : (
                    <div className="grid grid-cols-2 gap-5">
                      {THEMES.map((theme) => <GeometryTable key={theme} layers={layers[theme]} />)}
                    </div>
                  )}
                </div>

                {/* Clipped, so a tile's cast stays inside its own theme's cell. */}
                <div className="overflow-hidden border-t border-border-control">
                  {colorsShared
                    ? <ColorCell layers={layers.light} theme={null} palette={palette} label={t("shadows.spec.colorBoth")} numbered={numbered} />
                    : (
                      <div className="grid grid-cols-2">
                        {THEMES.map((theme) => (
                          <ColorCell key={theme} layers={layers[theme]} theme={theme} palette={palette} label={t(theme === "light" ? "shadows.spec.colorLight" : "shadows.spec.colorDark")} numbered={numbered} />
                        ))}
                      </div>
                    )}
                </div>

                <div className="flex-1 border-t border-border-control px-5 py-4">
                  <p className="text-sm font-medium">{t(`shadows.tokens.${name}`)}</p>
                  <p className="mt-0.5 font-mono text-xs whitespace-nowrap text-text-secondary">{`shadow-${name}`}</p>
                  <p className="mt-1.5 text-xs text-text-secondary text-pretty">{usesToken(source, "shadow", name) ? t(`shadows.uses.${name}`) : t("notUsedYet")}</p>
                </div>
              </li>
            );
          })}
        </TokenGrid>
      </DesignSection>
    </DesignShell>
  );
}
