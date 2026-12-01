import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { DrawerDemo, DrawerOpenLook } from "./drawer-demo";

export function generateMetadata(): Metadata {
  return designMetadata("drawer", getTranslations("en", "SiteDesign")("drawer.lede"));
}

export default function DrawerPage() {
  const t = getTranslations("en", "SiteDesign");
  return (
    <DesignShell slug="drawer" title={t("pages.drawer")} lede={t("drawer.lede")}>
      <DesignSection id="try-it" title={t("componentGuide.tryIt")} description={t("drawer.sections.tryIt")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("drawer.examples.right")}><DrawerDemo side="right" /></DesignExample>
          <DesignExample label={t("drawer.examples.left")}><DrawerDemo side="left" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="anatomy" title={t("componentGuide.anatomy")} description={t("drawer.sections.anatomy")}>
        <ExampleGrid>
          <DesignExample label={t("drawer.examples.right")}><DrawerOpenLook side="right" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="sides" title={t("drawer.sections.sides.title")} description={t("drawer.sections.sides.description")}>
        <ExampleGrid>
          <DesignExample label={t("drawer.examples.left")}><DrawerOpenLook side="left" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("drawer.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("drawer.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
