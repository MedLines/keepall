import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { LibraryLayoutSwitch, NoteControls, PdfControls } from "./segmented-examples";

export function generateMetadata(): Metadata {
  return designMetadata("segmented-control", getTranslations("en", "SiteDesign")("segmentedControl.lede"));
}

export default function SegmentedControlPage() {
  const t = getTranslations("en", "SiteDesign");
  const caption = (id: "layout" | "noteControls" | "pdfPage" | "pdfPreview" | "pdfLoading") => t(`segmentedControl.captions.${id}`);
  return (
    <DesignShell slug="segmented-control" title={t("pages.segmentedControl")} lede={t("segmentedControl.lede")}>
      <DesignSection id="inApp" title={t("segmentedControl.sections.inApp.title")} description={t("segmentedControl.sections.inApp.description")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={caption("layout")}><LibraryLayoutSwitch /></DesignExample>
          <DesignExample label={caption("noteControls")}><NoteControls /></DesignExample>
          <DesignExample label={caption("pdfPage")} className="sm:col-span-2"><PdfControls /></DesignExample>
          <DesignExample label={caption("pdfPreview")} className="sm:col-span-2"><PdfControls controlSize="md" preview /></DesignExample>
          <DesignExample label={caption("pdfLoading")} className="sm:col-span-2"><PdfControls loading /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("usage.title")} description={t("usage.description")}>
        <DesignUsage useLabel={t("usage.use")} use={t("segmentedControl.use")} insteadLabel={t("usage.instead")} instead={t("segmentedControl.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
