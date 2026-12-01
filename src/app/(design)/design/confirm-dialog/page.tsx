import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { ConfirmDialogDemo } from "./confirm-dialog-demo";

export function generateMetadata(): Metadata {
  return designMetadata("confirm-dialog", getTranslations("en", "SiteDesign")("confirmDialog.lede"));
}

// ConfirmDialog portals to the document body and takes no container, so it can't be held open in place on
// the page: every example is a live trigger that opens the real dialog in that state.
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

      <DesignSection id="states" title={t("confirmDialog.sections.states.title")} description={t("confirmDialog.sections.states.description")}>
        <ExampleGrid className="sm:grid-cols-3">
          <DesignExample label={t("confirmDialog.examples.busy")}><ConfirmDialogDemo kind="busy" /></DesignExample>
          <DesignExample label={t("confirmDialog.examples.busyCancel")}><ConfirmDialogDemo kind="busyCancel" /></DesignExample>
          <DesignExample label={t("confirmDialog.examples.error")}><ConfirmDialogDemo kind="error" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("confirmDialog.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("confirmDialog.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
