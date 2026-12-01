import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { readColorRoles } from "../colors/color-roles";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignSection } from "../design-section";
import { ThemeStage, TokenCard, TokenGrid, type Theme } from "../foundation-parts";
import { ShadowValues, type ShadowLayerSpec, type ShadowValueLabels } from "./shadow-values";
import { SHADOW_TOKENS, readAppSource, readShadows, shadowInk, shadowLayers, usesToken } from "../foundation-tokens";

export function generateMetadata(): Metadata {
  return designMetadata("shadows", getTranslations("en", "SiteDesign")("shadows.lede"));
}

const THEMES: readonly Theme[] = ["light", "dark"];

// Two layouts for the values are under review; ?values=b shows the table. Remove the switch once one is picked.
export default async function ShadowsPage({ searchParams }: { searchParams: Promise<{ values?: string | string[] }> }) {
  const variant = (await searchParams).values === "b" ? "b" : "a";
  const t = getTranslations("en", "SiteDesign");
  const css = readFileSync(join(process.cwd(), "src/app/styles/tokens.css"), "utf8");
  const palette = new Map(readColorRoles(css).map((role) => [role.name, role]));
  const shadows = new Map(readShadows(css).map((shadow) => [shadow.name, shadow]));
  const source = readAppSource();
  const px = (value: number) => t("shadows.spec.px", { value: String(value) });
  /** A shadow's layers for people: lengths with their unit, the colour as black or white at a percentage. */
  const describe = (value: string): ShadowLayerSpec[] => shadowLayers(value).map(({ x, y, blur, spread, color }) => {
    const { ink, percent } = shadowInk(color);
    return {
      x: px(x), y: px(y), blur: px(blur), spread: px(spread), hasX: x !== 0, hasSpread: spread !== 0, color,
      numbers: { x: String(x), y: String(y), blur: String(blur), spread: String(spread) },
      ink: ink === "other" ? color : t(`shadows.layer.${ink}`, { percent: String(percent) }),
    };
  });
  const labels: ShadowValueLabels = {
    theme: t("shadows.spec.theme"), light: t("themeLight"), dark: t("themeDark"), both: t("bothThemes"), layer: t("shadows.spec.layer"),
    layerNumbers: [1, 2, 3, 4].map((number) => t("shadows.spec.layerNumber", { number: String(number) })),
    x: t("shadows.spec.x"), y: t("shadows.spec.y"), blur: t("shadows.spec.blur"), spread: t("shadows.spec.spread"), color: t("shadows.spec.color"),
    lengthsInPx: t("shadows.spec.lengthsInPx"),
    headers: Object.fromEntries((["x", "y", "blur", "spread"] as const).map((key) => [key, t("shadows.spec.withUnit", { label: t(`shadows.spec.${key}`) })])) as ShadowValueLabels["headers"],
  };
  return (
    <DesignShell slug="shadows" title={t("pages.shadows")} lede={t("shadows.lede")}>
      <DesignSection id="elevation" title={t("shadows.sections.elevation.title")} description={t("shadows.sections.elevation.description")}>
        <TokenGrid className="sm:grid-cols-2">
          {SHADOW_TOKENS.map((name) => {
            const shadow = shadows.get(name);
            if (!shadow) return null;
            return (
              <TokenCard key={name} name={t(`shadows.tokens.${name}`)} token={`shadow-${name}`} use={usesToken(source, "shadow", name) ? t(`shadows.uses.${name}`) : t("notUsedYet")} values={[]}
                details={<ShadowValues light={describe(shadow.light)} dark={describe(shadow.dark)} variant={variant} labels={labels} />}>
                <div className="grid grid-cols-2 overflow-hidden">
                  {THEMES.map((theme) => (
                    <ThemeStage key={theme} theme={theme} palette={palette} vars={{ "--specimen-shadow": shadow[theme] }} className="grid h-36 place-items-center p-8">
                      <span className="size-full rounded-control-xl bg-(--stage-surface) shadow-(--specimen-shadow)" />
                    </ThemeStage>
                  ))}
                </div>
              </TokenCard>
            );
          })}
        </TokenGrid>
      </DesignSection>
    </DesignShell>
  );
}
