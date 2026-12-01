import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { ItemCardDemo } from "../menu/item-card-demo";
import { LogoMenuDemo, LogoMenuOpenLook } from "./context-menu-demo";

export function generateMetadata(): Metadata {
  return designMetadata("context-menu", getTranslations("en", "SiteDesign")("contextMenu.lede"));
}

export default function ContextMenuPage() {
  const t = getTranslations("en", "SiteDesign");
  return (
    <DesignShell slug="context-menu" title={t("pages.contextMenu")} lede={t("contextMenu.lede")}>
      <DesignSection id="try-it" title={t("componentGuide.tryIt")} description={t("contextMenu.sections.tryIt")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("contextMenu.usages.logo")}><LogoMenuDemo /></DesignExample>
          <DesignExample label={t("contextMenu.usages.itemCard")}><ItemCardDemo /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="anatomy" title={t("componentGuide.anatomy")} description={t("contextMenu.sections.anatomy")}>
        <ExampleGrid>
          <DesignExample label={t("contextMenu.usages.logoOpen")}><LogoMenuOpenLook /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("contextMenu.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("contextMenu.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
