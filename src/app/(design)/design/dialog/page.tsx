import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { CompareDialogDemo, CompareDialogOpenLook, NestedDialogDemo } from "./dialog-demo";

export function generateMetadata(): Metadata {
  return designMetadata("dialog", getTranslations("en", "SiteDesign")("dialog.lede"));
}

export default function DialogPage() {
  const t = getTranslations("en", "SiteDesign");
  return (
    <DesignShell slug="dialog" title={t("pages.dialog")} lede={t("dialog.lede")}>
      <DesignSection id="try-it" title={t("componentGuide.tryIt")} description={t("dialog.sections.tryIt")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("dialog.examples.wide")}><CompareDialogDemo /></DesignExample>
          <DesignExample label={t("dialog.examples.nested")}><NestedDialogDemo /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="anatomy" title={t("componentGuide.anatomy")} description={t("dialog.sections.anatomy")}>
        <ExampleGrid>
          <DesignExample label={t("dialog.examples.wide")}><CompareDialogOpenLook /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("dialog.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("dialog.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
