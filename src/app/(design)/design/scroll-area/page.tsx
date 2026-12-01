import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { BothDirections, NotePreview, ReviewChoices } from "./scroll-area-examples";

export function generateMetadata(): Metadata {
  return designMetadata("scroll-area", getTranslations("en", "SiteDesign")("scrollArea.lede"));
}

export default function ScrollAreaPage() {
  const t = getTranslations("en", "SiteDesign");
  return (
    <DesignShell slug="scroll-area" title={t("pages.scrollArea")} lede={t("scrollArea.lede")}>
      <DesignSection id="inApp" title={t("scrollArea.sections.inApp.title")} description={t("scrollArea.sections.inApp.description")}>
        <ExampleGrid className="lg:grid-cols-2">
          <DesignExample label={t("scrollArea.captions.notePreview")}><NotePreview /></DesignExample>
          <DesignExample label={t("scrollArea.captions.shortNote")}><NotePreview short /></DesignExample>
          <DesignExample label={t("scrollArea.captions.reviewChoices")} className="lg:col-span-2"><ReviewChoices /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="unused" title={t("unused.title")} description={t("unused.description")}>
        <ExampleGrid>
          <DesignExample label={t("scrollArea.captions.both")}><BothDirections /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("usage.title")} description={t("usage.description")}>
        <DesignUsage useLabel={t("usage.use")} use={t("scrollArea.use")} insteadLabel={t("usage.instead")} instead={t("scrollArea.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
