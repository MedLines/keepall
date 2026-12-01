import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { ConfirmDialogDemo, ConfirmDialogOpenLook } from "./confirm-dialog-demo";

export function generateMetadata(): Metadata {
  return designMetadata("confirm-dialog", getTranslations("en", "SiteDesign")("confirmDialog.lede"));
}

export default function ConfirmDialogPage() {
  const t = getTranslations("en", "SiteDesign");
  return (
    <DesignShell slug="confirm-dialog" title={t("pages.confirmDialog")} lede={t("confirmDialog.lede")}>
      <DesignSection id="try-it" title={t("componentGuide.tryIt")} description={t("confirmDialog.sections.tryIt")}>
        <ExampleGrid className="sm:grid-cols-3">
          <DesignExample label={t("confirmDialog.examples.default")}><ConfirmDialogDemo kind="delete" /></DesignExample>
          <DesignExample label={t("confirmDialog.examples.details")}><ConfirmDialogDemo kind="trash" /></DesignExample>
          <DesignExample label={t("confirmDialog.examples.fails")}><ConfirmDialogDemo kind="fails" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="anatomy" title={t("componentGuide.anatomy")} description={t("confirmDialog.sections.anatomy")}>
        <ExampleGrid>
          <DesignExample label={t("confirmDialog.examples.details")}><ConfirmDialogOpenLook kind="details" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="states" title={t("confirmDialog.sections.states.title")} description={t("confirmDialog.sections.states.description")}>
        <ExampleGrid className="lg:grid-cols-2">
          <DesignExample label={t("confirmDialog.examples.default")}><ConfirmDialogOpenLook kind="default" /></DesignExample>
          <DesignExample label={t("confirmDialog.examples.busy")}><ConfirmDialogOpenLook kind="busy" /></DesignExample>
          <DesignExample label={t("confirmDialog.examples.busyCancel")}><ConfirmDialogOpenLook kind="busyCancel" /></DesignExample>
          <DesignExample label={t("confirmDialog.examples.error")}><ConfirmDialogOpenLook kind="error" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("confirmDialog.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("confirmDialog.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
