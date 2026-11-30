import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import manifest from "@/app/manifest";
import { LogoIcon } from "@/components/ui/icons";
import { getTranslations } from "@/i18n/server";
import { readColorRoles } from "../colors/color-roles";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignSection } from "../design-section";
import { ThemeStage, TokenCard, TokenGrid, type Palette, type Theme } from "../foundation-parts";

export function generateMetadata(): Metadata {
  return designMetadata("brand", getTranslations("en", "SiteDesign")("brand.lede"));
}

const LAYERS = ["bottom", "middle", "top"] as const;
const THEMES: readonly Theme[] = ["light", "dark"];

/** A layer's solid fill, read from its SVG in public/icons. */
function layerFill(layer: (typeof LAYERS)[number]): string {
  const svg = readFileSync(join(process.cwd(), `public/icons/keepall-${layer}.svg`), "utf8");
  return /fill="(oklch\([^"]+\))"/.exec(svg)?.[1] ?? "";
}

/** The mark beside the name, as the site headers set it; `large` doubles it. */
function Wordmark({ name, large = false }: { name: string; large?: boolean }) {
  return (
    <span className={`flex items-center font-semibold tracking-heading ${large ? "gap-2 text-4xl" : "gap-1 text-lg"}`}>
      <LogoIcon className={large ? "size-16" : "size-8"} />
      <span>{name}</span>
    </span>
  );
}

function ThemePair({ palette, labels, children }: { palette: Palette; labels: Record<Theme, string>; children: ReactNode }) {
  return (
    <div className="grid overflow-hidden rounded-panel border border-border-control sm:grid-cols-2">
      {THEMES.map((theme) => (
        <ThemeStage key={theme} theme={theme} palette={palette} className="flex flex-col">
          <div aria-hidden="true" inert className="flex min-h-44 flex-1 flex-col items-center justify-center gap-8 p-8">{children}</div>
          <p className="px-4 pb-3 text-center text-xs text-(--stage-muted)">{labels[theme]}</p>
        </ThemeStage>
      ))}
    </div>
  );
}

export default function BrandPage() {
  const t = getTranslations("en", "SiteDesign");
  const palette = new Map(readColorRoles(readFileSync(join(process.cwd(), "src/app/styles/tokens.css"), "utf8")).map((role) => [role.name, role]));
  const themeLabels = { light: t("themeLight"), dark: t("themeDark") };
  const section = (id: "wordmark" | "mark" | "appIcons" | "colors") =>
    ({ id, title: t(`brand.sections.${id}.title`), description: t(`brand.sections.${id}.description`) });
  const icons = (manifest().icons ?? []).filter((icon) => icon.sizes === "512x512");

  return (
    <DesignShell slug="brand" title={t("pages.brand")} lede={t("brand.lede")}>
      <DesignSection {...section("wordmark")}>
        <ThemePair palette={palette} labels={themeLabels}>
          <Wordmark name={t("brand.wordmark")} />
          <Wordmark name={t("brand.wordmark")} large />
        </ThemePair>
      </DesignSection>

      <DesignSection {...section("mark")}>
        <ThemePair palette={palette} labels={themeLabels}>
          <LogoIcon className="size-24" />
        </ThemePair>
      </DesignSection>

      <DesignSection {...section("appIcons")}>
        <TokenGrid className="grid-cols-2">
          {icons.map((icon) => {
            const src = icon.src.replace(/\?.*$/, "");
            const size = icon.sizes ?? "";
            return (
              <TokenCard key={src} name={t(icon.purpose === "maskable" ? "brand.maskableIcon" : "brand.anyIcon", { size: size.replace("x", " × ") })} token={src} values={[]}>
                <div className="grid place-items-center bg-bg-raised p-6 sm:p-10">
                  <Image src={src} alt="" width={160} height={160} className="size-24 sm:size-40" />
                </div>
              </TokenCard>
            );
          })}
        </TokenGrid>
      </DesignSection>

      <DesignSection {...section("colors")}>
        <TokenGrid className="grid-cols-2 sm:grid-cols-3">
          {LAYERS.map((layer) => {
            const fill = layerFill(layer);
            return (
              <TokenCard key={layer} name={t(`brand.layers.${layer}`)} token={`keepall-${layer}.svg`} values={[{ value: fill.replace(/(\d+\.\d{3})\d+/g, "$1") }]}>
                {/* Inline style: a runtime value, the layer's fill as read from its SVG. Custom properties pass shadcn/no-inline-styles outright. */}
                <div className="grid h-20 bg-bg-canvas p-2 sm:h-24 sm:p-3" style={{ "--layer-fill": fill } as CSSProperties}>
                  <span className="rounded-control-md border border-border-control bg-(--layer-fill)" />
                </div>
              </TokenCard>
            );
          })}
        </TokenGrid>
      </DesignSection>
    </DesignShell>
  );
}
