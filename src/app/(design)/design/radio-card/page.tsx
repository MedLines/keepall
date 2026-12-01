import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { ModalDialogOpenLook } from "../modal-dialog/modal-dialog-demo";
import { CollectionDeleteOptionsDemo } from "./radio-card-demo";

export function generateMetadata(): Metadata {
  return designMetadata("radio-card", getTranslations("en", "SiteDesign")("radioCard.lede"));
}

export default function RadioCardPage() {
  const t = getTranslations("en", "SiteDesign");
  return (
    <DesignShell slug="radio-card" title={t("pages.radioCard")} lede={t("radioCard.lede")}>
      <DesignSection id="states" title={t("radioCard.sections.states.title")} description={t("radioCard.sections.states.description")}>
        <ExampleGrid className="lg:grid-cols-2">
          <DesignExample label={t("radioCard.usages.deleteOptions")}><CollectionDeleteOptionsDemo /></DesignExample>
          <DesignExample label={t("radioCard.usages.deleteOptionsBusy")}><CollectionDeleteOptionsDemo busy /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="in-a-dialog" title={t("radioCard.sections.inDialog.title")} description={t("radioCard.sections.inDialog.description")}>
        <ExampleGrid>
          <DesignExample label={t("radioCard.usages.linkConflict")}><ModalDialogOpenLook usage="linkConflict" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("radioCard.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("radioCard.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
