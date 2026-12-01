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
  const caption = (key: "emptyTrash" | "emptyTrashFails" | "deleteCollection" | "emptyTrashBusy" | "replaceLibrary" | "emptyTrashError") => t(`confirmDialog.usages.${key}`);
  return (
    <DesignShell slug="confirm-dialog" title={t("pages.confirmDialog")} lede={t("confirmDialog.lede")}>
      <DesignSection id="try-it" title={t("componentGuide.tryIt")} description={t("confirmDialog.sections.tryIt")}>
        <ExampleGrid className="sm:grid-cols-3">
          <DesignExample label={caption("emptyTrash")}><ConfirmDialogDemo usage="emptyTrash" /></DesignExample>
          <DesignExample label={caption("deleteCollection")}><ConfirmDialogDemo usage="deleteCollection" /></DesignExample>
          <DesignExample label={caption("emptyTrashFails")}><ConfirmDialogDemo usage="emptyTrash" fails /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="anatomy" title={t("componentGuide.anatomy")} description={t("confirmDialog.sections.anatomy")}>
        <ExampleGrid>
          <DesignExample label={caption("deleteCollection")}><ConfirmDialogOpenLook usage="deleteCollection" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="states" title={t("confirmDialog.sections.states.title")} description={t("confirmDialog.sections.states.description")}>
        <ExampleGrid className="lg:grid-cols-2">
          <DesignExample label={caption("emptyTrash")}><ConfirmDialogOpenLook usage="emptyTrash" /></DesignExample>
          <DesignExample label={caption("emptyTrashBusy")}><ConfirmDialogOpenLook usage="emptyTrash" state="busy" /></DesignExample>
          <DesignExample label={caption("emptyTrashError")}><ConfirmDialogOpenLook usage="emptyTrash" state="error" /></DesignExample>
          <DesignExample label={caption("replaceLibrary")}><ConfirmDialogOpenLook usage="replaceLibrary" state="busy" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("confirmDialog.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("confirmDialog.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
