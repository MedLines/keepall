import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { HorizontalPanel, PdfPage, PreviewCaption, PreviewNote } from "./scroll-panel-examples";

export function generateMetadata(): Metadata {
  return designMetadata("scroll-panel", getTranslations("en", "SiteDesign")("scrollPanel.lede"));
}

export default function ScrollPanelPage() {
  const t = getTranslations("en", "SiteDesign");
  return (
    <DesignShell slug="scroll-panel" title={t("pages.scrollPanel")} lede={t("scrollPanel.lede")}>
      <DesignSection id="inApp" title={t("scrollPanel.sections.inApp.title")} description={t("scrollPanel.sections.inApp.description")}>
        <ExampleGrid className="lg:grid-cols-2">
          <DesignExample label={t("scrollPanel.captions.previewNote")}><PreviewNote /></DesignExample>
          <DesignExample label={t("scrollPanel.captions.previewCaption")}><PreviewCaption /></DesignExample>
          <DesignExample label={t("scrollPanel.captions.pdfPage")} className="lg:col-span-2"><PdfPage /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="unused" title={t("unused.title")} description={t("unused.description")}>
        <ExampleGrid>
          <DesignExample label={t("scrollPanel.captions.horizontal")}><HorizontalPanel /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("usage.title")} description={t("usage.description")}>
        <DesignUsage useLabel={t("usage.use")} use={t("scrollPanel.use")} insteadLabel={t("usage.instead")} instead={t("scrollPanel.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
