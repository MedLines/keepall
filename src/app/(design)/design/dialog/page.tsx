import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { NoteCompareDemo } from "./dialog-demo";

export function generateMetadata(): Metadata {
  return designMetadata("dialog", getTranslations("en", "SiteDesign")("dialog.lede"));
}

// The app's Dialog surfaces (the compare view, the jump palette, Quick Preview, the image viewer) portal to the
// body and take no container, so they can't be held open in place: the page opens the real compare view live.
export default function DialogPage() {
  const t = getTranslations("en", "SiteDesign");
  return (
    <DesignShell slug="dialog" title={t("pages.dialog")} lede={t("dialog.lede")}>
      <DesignSection id="try-it" title={t("componentGuide.tryIt")} description={t("dialog.sections.tryIt")}>
        <ExampleGrid>
          <DesignExample label={t("dialog.usages.compare")}><NoteCompareDemo /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("dialog.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("dialog.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
