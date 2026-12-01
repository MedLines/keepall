import type { Metadata } from "next";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { DrawerDemo } from "./drawer-demo";
import { getDesignTranslations } from "@/i18n/design";

export function generateMetadata(): Metadata {
  return designMetadata("drawer", getDesignTranslations()("drawer.lede"));
}

export default function DrawerPage() {
  const t = getDesignTranslations();
  return (
    <DesignShell slug="drawer" title={t("pages.drawer")} lede={t("drawer.lede")}>
      <DesignSection id="in-the-app" title={t("drawer.sections.inApp.title")} description={t("drawer.sections.inApp.description")}>
        <ExampleGrid>
          <DesignExample label={t("componentGuide.notUsed")}><DrawerDemo /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("drawer.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("drawer.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
