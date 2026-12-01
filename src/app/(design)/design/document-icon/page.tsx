import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { DocumentCardDemo, MarkdownNoteDemo, PdfUnavailableDemo } from "./document-icon-demo";

export function generateMetadata(): Metadata {
  return designMetadata("document-icon", getTranslations("en", "SiteDesign")("documentIcon.lede"));
}

export default function DocumentIconPage() {
  const t = getTranslations("en", "SiteDesign");
  return (
    <DesignShell slug="document-icon" title={t("pages.documentIcon")} lede={t("documentIcon.lede")}>
      <DesignSection id="cards" title={t("documentIcon.sections.cards.title")} description={t("documentIcon.sections.cards.description")}>
        <ExampleGrid className="sm:grid-cols-2 lg:grid-cols-3">
          <DesignExample label={t("documentIcon.usages.textCard")}><DocumentCardDemo format="text" /></DesignExample>
          <DesignExample label={t("documentIcon.usages.markdownCard")}><DocumentCardDemo format="markdown" /></DesignExample>
          <DesignExample label={t("documentIcon.usages.pdfUnavailable")}><PdfUnavailableDemo /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="empty-and-notes" title={t("documentIcon.sections.details.title")} description={t("documentIcon.sections.details.description")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("documentIcon.usages.emptyText")}><DocumentCardDemo format="text" empty /></DesignExample>
          <DesignExample label={t("documentIcon.usages.markdownNote")}><MarkdownNoteDemo /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("documentIcon.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("documentIcon.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
