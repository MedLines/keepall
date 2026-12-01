import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { MenuDemo, MenuOpenLook } from "./menu-demo";

export function generateMetadata(): Metadata {
  return designMetadata("menu", getTranslations("en", "SiteDesign")("menu.lede"));
}

export default function MenuPage() {
  const t = getTranslations("en", "SiteDesign");
  return (
    <DesignShell slug="menu" title={t("pages.menu")} lede={t("menu.lede")}>
      <DesignSection id="try-it" title={t("componentGuide.tryIt")} description={t("menu.sections.tryIt")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("menu.examples.iconTrigger")}><MenuDemo trigger="icon" /></DesignExample>
          <DesignExample label={t("menu.examples.textTrigger")}><MenuDemo trigger="text" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="anatomy" title={t("componentGuide.anatomy")} description={t("menu.sections.anatomy")}>
        <ExampleGrid>
          <DesignExample label={t("menu.examples.highlighted")}><MenuOpenLook highlight="pin" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="items" title={t("menu.sections.items.title")} description={t("menu.sections.items.description")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("menu.examples.itemsDefault")}><MenuOpenLook highlight="edit" twoLines /></DesignExample>
          <DesignExample label={t("menu.examples.dangerHighlighted")}><MenuOpenLook highlight="trash" twoLines /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("menu.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("menu.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
