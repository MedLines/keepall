import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { ModalDialogDemo } from "./modal-dialog-demo";

export function generateMetadata(): Metadata {
  return designMetadata("modal-dialog", getTranslations("en", "SiteDesign")("modalDialog.lede"));
}

// ModalDialog portals to the document body and takes no container, so it can't be held open in place on the
// page: every example is a live trigger that opens the real dialog at that size or in that state.
export default function ModalDialogPage() {
  const t = getTranslations("en", "SiteDesign");
  return (
    <DesignShell slug="modal-dialog" title={t("pages.modalDialog")} lede={t("modalDialog.lede")}>
      <DesignSection id="sizes" title={t("modalDialog.sections.sizes.title")} description={t("modalDialog.sections.sizes.description")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("modalDialog.examples.compact")}><ModalDialogDemo kind="compact" /></DesignExample>
          <DesignExample label={t("modalDialog.examples.editor")}><ModalDialogDemo kind="editor" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="states" title={t("modalDialog.sections.states.title")} description={t("modalDialog.sections.states.description")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("modalDialog.examples.saving")}><ModalDialogDemo kind="saving" /></DesignExample>
          <DesignExample label={t("modalDialog.examples.footerOnly")}><ModalDialogDemo kind="footerOnly" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("modalDialog.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("modalDialog.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
