import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignSection } from "../design-section";
import { TokenCard, TokenGrid } from "../foundation-parts";
import { CORNER_SHAPE_TOKENS, RADIUS_CLASS, RADIUS_TOKENS, readAppSource, readTokenSources, readTokens, remToPx, supportsBlock, usesToken } from "../foundation-tokens";

export function generateMetadata(): Metadata {
  return designMetadata("radius", getTranslations("en", "SiteDesign")("radius.lede"));
}

/** The element each corner shape is drawn on: the real classes that carry it in components.css and library.css. */
const SHAPE_SPECIMEN: Record<(typeof CORNER_SHAPE_TOKENS)[number], string> = {
  control: "control-squircle h-14 w-40",
  panel: "library-panel h-28 w-40",
};

function withPx(value: string): string {
  const px = remToPx(value);
  return px === null ? value : `${px} px · ${value}`;
}

export default function RadiusPage() {
  const t = getTranslations("en", "SiteDesign");
  const { tokens } = readTokenSources();
  const radii = new Map(readTokens(tokens, "radius").map((token) => [token.name, token.value]));
  // components.css raises some radii inside its corner-shape @supports block (card: 64px squircle, 24px round otherwise).
  const components = readFileSync(join(process.cwd(), "src/app/styles/components.css"), "utf8");
  const shaped = new Map(readTokens(supportsBlock(components, "(corner-shape: squircle)"), "radius").map((token) => [token.name, token.value]));
  const source = readAppSource();
  const use = (name: (typeof RADIUS_TOKENS)[number]) =>
    usesToken(source, "rounded", name) || usesToken(source, "radius", name) ? t(`radius.uses.${name}`) : t("notUsedYet");
  const shapes = new Map(readTokens(tokens, "corner-shape").map((token) => [token.name, token.value]));
  const section = (id: "scale" | "shape") => ({ id, title: t(`radius.sections.${id}.title`), description: t(`radius.sections.${id}.description`) });

  return (
    <DesignShell slug="radius" title={t("pages.radius")} lede={t("radius.lede")}>
      <DesignSection {...section("scale")}>
        <TokenGrid>
          {RADIUS_TOKENS.map((name) => {
            const value = radii.get(name) ?? "";
            const raised = shaped.get(name);
            const values = raised
              ? [{ label: t("radius.withCornerShape"), value: withPx(raised) }, { label: t("radius.withoutCornerShape"), value: withPx(value) }]
              : [{ value: withPx(value) }];
            return (
              <TokenCard key={name} name={t(`radius.tokens.${name}`)} token={RADIUS_CLASS[name]} use={use(name)} values={values}>
                <div className="grid h-32 place-items-center bg-bg-canvas p-4 sm:h-40">
                  <span className={`size-20 border border-border-edge bg-bg-raised sm:size-28 ${RADIUS_CLASS[name]} ${raised ? "media-squircle" : ""}`} />
                </div>
              </TokenCard>
            );
          })}
        </TokenGrid>
      </DesignSection>

      <DesignSection {...section("shape")}>
        <TokenGrid className="sm:grid-cols-2">
          {CORNER_SHAPE_TOKENS.map((name) => (
            <TokenCard key={name} name={t(`radius.shapes.${name}`)} token={`--corner-shape-${name}`} values={[{ value: shapes.get(name) ?? "" }]}>
              <div className="grid h-40 place-items-center bg-bg-canvas p-4">
                <span className={`border border-border-edge bg-bg-raised ${SHAPE_SPECIMEN[name]}`} />
              </div>
            </TokenCard>
          ))}
        </TokenGrid>
      </DesignSection>
    </DesignShell>
  );
}
