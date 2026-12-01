import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { readColorRoles } from "../colors/color-roles";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignSection } from "../design-section";
import { ThemeStage, TokenCard, TokenGrid, type Theme } from "../foundation-parts";
import { SHADOW_TOKENS, readAppSource, readShadows, shadowInk, shadowLayers, usesToken } from "../foundation-tokens";

export function generateMetadata(): Metadata {
  return designMetadata("shadows", getTranslations("en", "SiteDesign")("shadows.lede"));
}

const THEMES: readonly Theme[] = ["light", "dark"];

export default function ShadowsPage() {
  const t = getTranslations("en", "SiteDesign");
  const css = readFileSync(join(process.cwd(), "src/app/styles/tokens.css"), "utf8");
  const palette = new Map(readColorRoles(css).map((role) => [role.name, role]));
  const shadows = new Map(readShadows(css).map((shadow) => [shadow.name, shadow]));
  const source = readAppSource();
  /** A shadow as one line per layer for people: "Y 4 · Blur 16 · Black 6%", offsets and spread only when set. */
  const describe = (value: string) => shadowLayers(value).map(({ x, y, blur, spread, color }) => {
    const { ink, percent } = shadowInk(color);
    return [
      x ? t("shadows.layer.x", { value: String(x) }) : null,
      y ? t("shadows.layer.y", { value: String(y) }) : null,
      blur ? t("shadows.layer.blur", { value: String(blur) }) : null,
      spread ? t("shadows.layer.spread", { value: String(spread) }) : null,
      ink === "other" ? color : t(`shadows.layer.${ink}`, { percent: String(percent) }),
    ].filter(Boolean).join(" · ");
  });

  return (
    <DesignShell slug="shadows" title={t("pages.shadows")} lede={t("shadows.lede")}>
      <DesignSection id="elevation" title={t("shadows.sections.elevation.title")} description={t("shadows.sections.elevation.description")}>
        <TokenGrid className="sm:grid-cols-2">
          {SHADOW_TOKENS.map((name) => {
            const shadow = shadows.get(name);
            if (!shadow) return null;
            const light = describe(shadow.light);
            const dark = describe(shadow.dark);
            const values = light.join() === dark.join()
              ? [{ label: t("bothThemes"), value: light }]
              : [{ label: t("themeLight"), value: light }, { label: t("themeDark"), value: dark }];
            return (
              <TokenCard key={name} name={t(`shadows.tokens.${name}`)} token={`shadow-${name}`} use={usesToken(source, "shadow", name) ? t(`shadows.uses.${name}`) : t("notUsedYet")} values={values}>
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
