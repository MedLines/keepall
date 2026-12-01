import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import manifest from "@/app/manifest";
import { oklchToHex } from "@/color-format.mjs";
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

type Stop = { color: string; opacity: string };

/** A layer's face: the gradient its top shape is filled with, read from its SVG in public/icons. */
function layerGradient(layer: (typeof LAYERS)[number]): [Stop, Stop] | null {
  const svg = readFileSync(join(process.cwd(), `public/icons/keepall-${layer}.svg`), "utf8");
  const face = /<g filter="[^"]*"[^>]*>\s*<path[^>]*fill="url\(#([^)]+)\)"/.exec(svg)?.[1];
  const gradient = face ? new RegExp(`<linearGradient id="${face}"[^>]*>([^]*?)</linearGradient>`).exec(svg)?.[1] : undefined;
  const stops = [...(gradient ?? "").matchAll(/<stop[^>]*?stop-color="([^"]+)"(?:[^>]*?stop-opacity="([^"]+)")?/g)].map(([, color, opacity]) => ({ color, opacity: opacity ?? "1" }));
  return stops.length === 2 ? [stops[0], stops[1]] : null;
}

/** A stop as CSS, its opacity folded into the colour. */
const stopColor = ({ color, opacity }: Stop) => (opacity === "1" ? color : color.replace(/\)$/, ` / ${opacity})`));

/** The two lockups the app and the sites draw, set as their headers set them. */
function Lockups({ name }: { name: string }) {
  return (
    <>
      {/* The app sidebar (library-shell.tsx). */}
      <span className="flex items-center text-xl font-medium leading-7"><LogoIcon className="size-9" /><span>{name}</span></span>
      {/* The website and design-site headers (marketing-navigation.tsx, design-chrome.tsx). */}
      <span className="flex items-center gap-1 text-lg font-semibold tracking-heading"><LogoIcon className="size-8" /><span>{name}</span></span>
    </>
  );
}

function ThemePair({ palette, labels, children }: { palette: Palette; labels: Record<Theme, string>; children: ReactNode }) {
  return (
    <div className="grid overflow-hidden rounded-panel border border-border-control sm:grid-cols-2">
      {THEMES.map((theme) => (
        <ThemeStage key={theme} theme={theme} palette={palette} className="flex flex-col">
          <div aria-hidden="true" inert className="flex min-h-36 flex-1 flex-wrap items-center justify-center gap-8 p-8">{children}</div>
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
          <Lockups name={t("brand.wordmark")} />
        </ThemePair>
      </DesignSection>

      <DesignSection {...section("mark")}>
        <ThemePair palette={palette} labels={themeLabels}>
          <span className="flex items-end gap-6">
            <LogoIcon className="size-4" />
            <LogoIcon className="size-8" />
            <LogoIcon className="size-9" />
          </span>
        </ThemePair>
      </DesignSection>

      <DesignSection {...section("appIcons")}>
        <TokenGrid className="sm:grid-cols-2">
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
        <TokenGrid className="grid-cols-1 sm:grid-cols-3">
          {LAYERS.map((layer) => {
            const stops = layerGradient(layer);
            // A stop for people: its colour in hex, with its opacity when it is see-through.
            const stopLabel = ({ color, opacity }: Stop) => {
              const hex = oklchToHex(color).toUpperCase();
              return opacity === "1" ? hex : t("brand.stop", { color: hex, percent: String(Math.round(Number(opacity) * 100)) });
            };
            if (!stops) return null;
            return (
              <TokenCard key={layer} name={t(`brand.layers.${layer}`)} token={`keepall-${layer}.svg`} values={[{ label: t("brand.gradientStart"), value: stopLabel(stops[0]) }, { label: t("brand.gradientEnd"), value: stopLabel(stops[1]) }]}>
                {/* Inline style: runtime values, the layer's gradient stops as read from its SVG. Custom properties pass shadcn/no-inline-styles outright. */}
                <div className="grid h-20 bg-bg-canvas p-2 sm:h-24 sm:p-3" style={{ "--stop-from": stopColor(stops[0]), "--stop-to": stopColor(stops[1]) } as CSSProperties}>
                  <span className="rounded-control-md border border-border-control bg-linear-to-b from-(--stop-from) to-(--stop-to)" />
                </div>
              </TokenCard>
            );
          })}
        </TokenGrid>
      </DesignSection>
    </DesignShell>
  );
}
