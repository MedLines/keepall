import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { ItemCardDemo } from "./item-card-demo";
import { FolderMenuOpenLook, SaveAsMenuDemo, SaveAsMenuOpenLook } from "./menu-demo";

export function generateMetadata(): Metadata {
  return designMetadata("menu", getTranslations("en", "SiteDesign")("menu.lede"));
}

export default function MenuPage() {
  const t = getTranslations("en", "SiteDesign");
  const caption = (key: "itemCard" | "saveAs" | "folderOpen" | "folderDelete" | "saveAsOpen") => t(`menu.usages.${key}`);
  return (
    <DesignShell slug="menu" title={t("pages.menu")} lede={t("menu.lede")}>
      <DesignSection id="try-it" title={t("componentGuide.tryIt")} description={t("menu.sections.tryIt")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={caption("itemCard")}><ItemCardDemo /></DesignExample>
          <DesignExample label={caption("saveAs")}><SaveAsMenuDemo /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="anatomy" title={t("componentGuide.anatomy")} description={t("menu.sections.anatomy")}>
        <ExampleGrid>
          <DesignExample label={caption("folderOpen")}><FolderMenuOpenLook highlight="open" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="items" title={t("menu.sections.items.title")} description={t("menu.sections.items.description")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={caption("folderDelete")}><FolderMenuOpenLook highlight="delete" /></DesignExample>
          <DesignExample label={caption("saveAsOpen")}><SaveAsMenuOpenLook /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("menu.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("menu.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
