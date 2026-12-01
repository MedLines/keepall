import type { Metadata } from "next";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { ItemCardDemo } from "../menu/item-card-demo";
import { LogoMenuDemo } from "./context-menu-demo";
import { getDesignTranslations } from "@/i18n/design";

export function generateMetadata(): Metadata {
  return designMetadata("context-menu", getDesignTranslations()("contextMenu.lede"));
}

export default function ContextMenuPage() {
  const t = getDesignTranslations();
  return (
    <DesignShell slug="context-menu" title={t("pages.contextMenu")} lede={t("contextMenu.lede")}>
      <DesignSection id="try-it" title={t("componentGuide.tryIt")} description={t("contextMenu.sections.tryIt")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("contextMenu.usages.logo")}><LogoMenuDemo /></DesignExample>
          <DesignExample label={t("contextMenu.usages.itemCard")}><ItemCardDemo /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("contextMenu.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("contextMenu.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
