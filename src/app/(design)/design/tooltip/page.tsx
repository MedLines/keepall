import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { ThemeControl } from "@/app/theme-control";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { CardMetadataExample, HeldTooltip, PaletteExample, UndoExample, type HeldPlace } from "./tooltip-examples";

export function generateMetadata(): Metadata {
  return designMetadata("tooltip", getTranslations("en", "SiteDesign")("tooltip.lede"));
}

const HELD: readonly Exclude<HeldPlace, "inlineStart">[] = ["expand", "preview", "collection", "sidebar"];

export default function TooltipPage() {
  const t = getTranslations("en", "SiteDesign");
  const section = (id: "held" | "live") =>
    ({ id, title: t(`tooltip.sections.${id}.title`), description: t(`tooltip.sections.${id}.description`) });

  return (
    <DesignShell slug="tooltip" title={t("pages.tooltip")} lede={t("tooltip.lede")}>
      <DesignSection {...section("held")}>
        <ExampleGrid className="sm:grid-cols-2">
          {HELD.map((place) => <DesignExample key={place} label={t(`tooltip.captions.${place}`)}><HeldTooltip place={place} /></DesignExample>)}
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("live")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("tooltip.captions.theme")}><ThemeControl compact /></DesignExample>
          <DesignExample label={t("tooltip.captions.undo")}><UndoExample /></DesignExample>
          <DesignExample label={t("tooltip.captions.metadata")}><CardMetadataExample /></DesignExample>
          <DesignExample label={t("tooltip.captions.palette")}><PaletteExample /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="unused" title={t("unused.title")} description={t("unused.description")}>
        <ExampleGrid>
          <DesignExample label={t("tooltip.captions.inlineStart")}><div className="w-full max-w-72"><HeldTooltip place="inlineStart" /></div></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("usage.title")} description={t("usage.description")}>
        <DesignUsage useLabel={t("usage.use")} use={t("tooltip.use")} insteadLabel={t("usage.instead")} instead={t("tooltip.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
