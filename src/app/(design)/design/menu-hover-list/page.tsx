import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { ControlSelectDemo, HoverListOpenLook, SortSelectDemo } from "./menu-hover-list-demo";

export function generateMetadata(): Metadata {
  return designMetadata("menu-hover-list", getTranslations("en", "SiteDesign")("menuHoverList.lede"));
}

export default function MenuHoverListPage() {
  const t = getTranslations("en", "SiteDesign");
  return (
    <DesignShell slug="menu-hover-list" title={t("pages.menuHoverList")} lede={t("menuHoverList.lede")}>
      <DesignSection id="try-it" title={t("componentGuide.tryIt")} description={t("menuHoverList.sections.tryIt")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("menuHoverList.examples.sort")}><SortSelectDemo /></DesignExample>
          <DesignExample label={t("menuHoverList.examples.control")}><ControlSelectDemo /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="anatomy" title={t("componentGuide.anatomy")} description={t("menuHoverList.sections.anatomy")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("menuHoverList.examples.first")}><HoverListOpenLook selected="newest" /></DesignExample>
          <DesignExample label={t("menuHoverList.examples.third")}><HoverListOpenLook selected="title" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("menuHoverList.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("menuHoverList.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
