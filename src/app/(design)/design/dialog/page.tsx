import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { DialogSpecimen, OverlayStage } from "../overlay-specimens";
import { CompareDialogDemo, NestedDialogDemo } from "./dialog-demo";

export function generateMetadata(): Metadata {
  return designMetadata("dialog", getTranslations("en", "SiteDesign")("dialog.lede"));
}

export default function DialogPage() {
  const t = getTranslations("en", "SiteDesign");
  return (
    <DesignShell slug="dialog" title={t("pages.dialog")} lede={t("dialog.lede")}>
      <DesignSection id="try-it" title={t("componentGuide.tryIt")} description={t("dialog.sections.tryIt")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("dialog.examples.wide")}><CompareDialogDemo /></DesignExample>
          <DesignExample label={t("dialog.examples.nested")}><NestedDialogDemo /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="anatomy" title={t("componentGuide.anatomy")} description={t("dialog.sections.anatomy")}>
        <ExampleGrid>
          <DesignExample label={t("dialog.examples.wide")}>
            <OverlayStage className="grid place-items-center p-4 sm:p-10">
              <DialogSpecimen layout="plain" title={t("dialog.compareTitle")} description={t("dialog.compareDescription")} closeLabel={t("componentGuide.close")} className="max-w-2xl">
                <div className="grid gap-px bg-border-control sm:grid-cols-2">
                  <div className="flex flex-col gap-2 bg-bg-control px-6 py-5">
                    <p className="text-xs font-medium text-text-secondary">{t("dialog.before")}</p>
                    <p className="text-sm leading-relaxed text-text-primary">{t("dialog.beforeText")}</p>
                  </div>
                  <div className="flex flex-col gap-2 bg-bg-control px-6 py-5">
                    <p className="text-xs font-medium text-text-secondary">{t("dialog.after")}</p>
                    <p className="text-sm leading-relaxed text-text-primary">{t.rich("dialog.afterText", { added: (chunks) => <mark className="rounded-control-xs bg-bg-diff-added px-0.5 text-text-diff-added">{chunks}</mark> })}</p>
                  </div>
                </div>
              </DialogSpecimen>
            </OverlayStage>
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("dialog.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("dialog.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
