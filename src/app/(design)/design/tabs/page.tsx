import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { SettingsTabs } from "./settings-tabs";

export function generateMetadata(): Metadata {
  return designMetadata("tabs", getTranslations("en", "SiteDesign")("tabs.lede"));
}

export default function TabsPage() {
  const t = getTranslations("en", "SiteDesign");
  return (
    <DesignShell slug="tabs" title={t("pages.tabs")} lede={t("tabs.lede")}>
      <DesignSection id="inApp" title={t("tabs.sections.inApp.title")} description={t("tabs.sections.inApp.description")}>
        <ExampleGrid>
          <DesignExample label={t("tabs.captions.vertical")} className="hidden md:flex"><SettingsTabs /></DesignExample>
          <DesignExample label={t("tabs.captions.horizontal")}><SettingsTabs orientation="horizontal" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("usage.title")} description={t("usage.description")}>
        <DesignUsage useLabel={t("usage.use")} use={t("tabs.use")} insteadLabel={t("usage.instead")} instead={t("tabs.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
