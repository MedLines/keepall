import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { ScrollPanel } from "@/components/ui/scroll-panel";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignSection } from "../design-section";
import { SHADOW_TOKENS, readAppSource, readShadows, shadowInk, shadowLayers, usesToken, type ShadowLayer, type ShadowToken } from "../foundation-tokens";

export function generateMetadata(): Metadata {
  return designMetadata("shadows", getTranslations("en", "SiteDesign")("shadows.lede"));
}

/** Written out whole so Tailwind generates each class; the specimens follow the page's theme through them. */
const SHADOW_CLASS: Record<ShadowToken, string> = {
  edge: "shadow-edge",
  "thumbnail-edge": "shadow-thumbnail-edge",
  card: "shadow-card",
  "action-primary": "shadow-action-primary",
  "action-primary-hover": "shadow-action-primary-hover",
  panel: "shadow-panel",
  menu: "shadow-menu",
  inspect: "shadow-inspect",
  image: "shadow-image",
};

/** How far a shadow reaches: its deepest layer's offset plus blur, then its spread. Orders the scale lowest first. */
const reach = (layers: readonly ShadowLayer[]) => Math.max(...layers.map((layer) => Math.abs(layer.y) + layer.blur + Math.max(layer.spread, 0) / 10));

/**
 * A token's specimen on the raised surface, in the context it is drawn in where that matters: the primary
 * action on the real Button, the card on the library canvas with the card surface, the menu on the real
 * popover surface. Every other token is a plain surface tile.
 */
function Specimen({ name }: { name: ShadowToken }) {
  const tile = `rounded-control-xl bg-bg-surface ${SHADOW_CLASS[name]}`;
  const specimens: Partial<Record<ShadowToken, ReactNode>> = {
    "action-primary": <Button variant="primary" size="lg">{getTranslations("en", "SiteDesign")("shadows.sample.action")}</Button>,
    card: <span className="library-card block h-24 w-32 rounded-card bg-bg-card" />,
    menu: <span className="ui-popover block h-24 w-36" />,
    // A capture thumbnail: a picture in a small raised tile, where the edge keeps a pale image off the panel.
    "thumbnail-edge": (
      <span className={`block size-20 overflow-hidden rounded-control-md bg-bg-raised ${SHADOW_CLASS[name]}`}>
        <Image src="/icons/icon-512.png" alt="" width={80} height={80} className="size-full object-cover" />
      </span>
    ),
  };
  return (
    <div aria-hidden="true" inert className={`grid h-48 place-items-center p-10 ${name === "card" ? "bg-bg-canvas" : name === "thumbnail-edge" ? "bg-bg-surface" : "bg-bg-raised"}`}>
      {specimens[name] ?? <span className={`block h-24 w-32 ${tile}`} />}
    </div>
  );
}

export default function ShadowsPage() {
  const t = getTranslations("en", "SiteDesign");
  const css = readFileSync(join(process.cwd(), "src/app/styles/tokens.css"), "utf8");
  const shadows = new Map(readShadows(css).map((shadow) => [shadow.name, shadow]));
  const source = readAppSource();
  const tokens = SHADOW_TOKENS.flatMap((name) => {
    const shadow = shadows.get(name);
    return shadow ? [{ name, light: shadowLayers(shadow.light), dark: shadowLayers(shadow.dark) }] : [];
  }).sort((a, b) => reach(a.light) - reach(b.light));
  const showX = tokens.some((token) => token.light.some((layer) => layer.x !== 0));
  // Lengths are bare numbers (the section says they are in px), so every column fits a phone.
  const px = (value: number) => (value ? String(value) : "");
  const colorName = (color: string) => {
    const { ink, percent } = shadowInk(color);
    return ink === "other" ? color : t(`shadows.layer.${ink}`, { percent: String(percent) });
  };
  const columns = (showX ? ["x"] : []).concat(["y", "blur", "spread"]) as ("x" | "y" | "blur" | "spread")[];
  const head = "px-2 pb-3 sm:px-3 text-xs font-medium whitespace-nowrap text-text-secondary";
  const cell = "px-2 py-2.5 sm:px-3 text-sm tabular-nums whitespace-nowrap";

  return (
    <DesignShell slug="shadows" title={t("pages.shadows")} lede={t("shadows.lede")}>
      <DesignSection id="elevation" title={t("shadows.sections.elevation.title")} description={t("shadows.sections.elevation.description")}>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tokens.map(({ name }) => (
            <li key={name} className="flex flex-col overflow-hidden rounded-panel border border-border-control bg-bg-surface">
              <Specimen name={name} />
              <div className="flex-1 border-t border-border-control px-5 py-4">
                <p className="text-base font-medium">{t(`shadows.tokens.${name}`)}</p>
                <p className="mt-0.5 font-mono text-xs whitespace-nowrap text-text-secondary">{SHADOW_CLASS[name]}</p>
                <p className="mt-2 text-xs text-text-secondary text-pretty">{usesToken(source, "shadow", name) ? t(`shadows.uses.${name}`) : t("notUsedYet")}</p>
              </div>
            </li>
          ))}
        </ol>
      </DesignSection>

      <DesignSection id="values" title={t("shadows.sections.values.title")} description={t("shadows.sections.values.description")}>
        <div className="rounded-panel border border-border-control bg-bg-surface px-2 py-4 sm:px-3">
          {/* Scrolls sideways only if a narrow screen still cannot fit every column. */}
          <ScrollPanel orientation="horizontal">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-border-control">
                  <th scope="col" className={`${head} text-start max-sm:hidden`}>{t("shadows.spec.token")}</th>
                  {columns.map((key) => <th key={key} scope="col" className={`${head} text-end`}>{t(`shadows.spec.${key}`)}</th>)}
                  <th scope="col" className={`${head} text-start`}>{t("shadows.spec.light")}</th>
                  <th scope="col" className={`${head} text-start`}>{t("shadows.spec.dark")}</th>
                </tr>
              </thead>
              {tokens.map(({ name, light, dark }) => (
                <tbody key={name} className="border-b border-border-control last:border-b-0">
                  {/* On phones the token heads its own rows instead of taking a column. */}
                  <tr className="sm:hidden">
                    <th scope="rowgroup" colSpan={columns.length + 2} className="px-2 pt-3 text-start font-mono sm:px-3 text-xs font-normal text-text-secondary">{SHADOW_CLASS[name]}</th>
                  </tr>
                  {light.map((layer, index) => {
                    const darkColor = dark[index]?.color ?? "";
                    const shared = layer.color === darkColor;
                    return (
                      <tr key={index}>
                        {index === 0 ? (
                          <th scope="rowgroup" rowSpan={light.length} className={`${cell} align-top text-start font-mono text-xs font-normal max-sm:hidden`}>{SHADOW_CLASS[name]}</th>
                        ) : null}
                        {columns.map((key) => <td key={key} className={`${cell} text-end`}>{px(layer[key])}</td>)}
                        {shared
                          ? <td colSpan={2} className={cell}>{colorName(layer.color)}</td>
                          : <><td className={cell}>{colorName(layer.color)}</td><td className={cell}>{colorName(darkColor)}</td></>}
                      </tr>
                    );
                  })}
                </tbody>
              ))}
            </table>
          </ScrollPanel>
        </div>
      </DesignSection>
    </DesignShell>
  );
}
