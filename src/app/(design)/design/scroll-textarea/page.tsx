import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { CaptureLinkNote, DocumentNoteSaving, EditItemNotes, NoteEditorField } from "./textarea-examples";

export function generateMetadata(): Metadata {
  return designMetadata("scroll-textarea", getTranslations("en", "SiteDesign")("scrollTextarea.lede"));
}

export default function ScrollTextareaPage() {
  const t = getTranslations("en", "SiteDesign");
  return (
    <DesignShell slug="scroll-textarea" title={t("pages.scrollTextarea")} lede={t("scrollTextarea.lede")}>
      <DesignSection id="inApp" title={t("scrollTextarea.sections.inApp.title")} description={t("scrollTextarea.sections.inApp.description")}>
        <ExampleGrid className="lg:grid-cols-2">
          <DesignExample label={t("scrollTextarea.captions.editItem")}><EditItemNotes /></DesignExample>
          <DesignExample label={t("scrollTextarea.captions.noteEditor")}><NoteEditorField /></DesignExample>
          <DesignExample label={t("scrollTextarea.captions.captureNote")}><CaptureLinkNote /></DesignExample>
          <DesignExample label={t("scrollTextarea.captions.documentSaving")}><DocumentNoteSaving /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("usage.title")} description={t("usage.description")}>
        <DesignUsage useLabel={t("usage.use")} use={t("scrollTextarea.use")} insteadLabel={t("usage.instead")} instead={t("scrollTextarea.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
