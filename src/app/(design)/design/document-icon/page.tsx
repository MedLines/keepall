import type { Metadata } from "next";
import { DocumentIcon } from "@/components/ui/document-icon";
import type { DocumentFormat } from "@/domain/document";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";

export function generateMetadata(): Metadata {
  return designMetadata("document-icon", getTranslations("en", "SiteDesign")("documentIcon.lede"));
}

/** Every format DocumentIcon draws (DocumentFormat in src/domain/document.ts). */
const FORMATS: readonly DocumentFormat[] = ["pdf", "text", "markdown"];
const SIZES = [
  { name: "small", className: "size-4" },
  { name: "medium", className: "size-6" },
  { name: "large", className: "size-8" },
] as const;

export default function DocumentIconPage() {
  const t = getTranslations("en", "SiteDesign");
  const files: Record<DocumentFormat, { name: string; size: string }> = {
    pdf: { name: t("documentIcon.pdfFile"), size: t("documentIcon.pdfSize") },
    text: { name: t("documentIcon.textFile"), size: t("documentIcon.textSize") },
    markdown: { name: t("documentIcon.markdownFile"), size: t("documentIcon.markdownSize") },
  };
  return (
    <DesignShell slug="document-icon" title={t("pages.documentIcon")} lede={t("documentIcon.lede")}>
      <DesignSection id="formats" title={t("documentIcon.sections.formats.title")} description={t("documentIcon.sections.formats.description")}>
        <ExampleGrid className="sm:grid-cols-3">
          {FORMATS.map((format) => (
            <DesignExample key={format} label={t(`documentIcon.formatNames.${format}`)}>
              <DocumentIcon format={format} className="size-10" />
            </DesignExample>
          ))}
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="sizes" title={t("documentIcon.sections.sizes.title")} description={t("documentIcon.sections.sizes.description")}>
        <ExampleGrid className="sm:grid-cols-3">
          {SIZES.map((size) => (
            <DesignExample key={size.name} label={t(`documentIcon.sizeNames.${size.name}`)}>
              {FORMATS.map((format) => <DocumentIcon key={format} format={format} className={size.className} />)}
            </DesignExample>
          ))}
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="in-a-row" title={t("documentIcon.sections.inRow.title")} description={t("documentIcon.sections.inRow.description")}>
        <ExampleGrid>
          <DesignExample label={t("documentIcon.filesLabel")}>
            <ul aria-label={t("documentIcon.filesLabel")} className="flex w-full max-w-md flex-col gap-px overflow-hidden rounded-input border border-border-control bg-border-control">
              {FORMATS.map((format) => (
                <li key={format} className="flex items-center gap-3 bg-bg-control px-4 py-3 text-sm">
                  <DocumentIcon format={format} />
                  <span className="min-w-0 flex-1 truncate text-text-primary">{files[format].name}</span>
                  <span className="text-xs tabular-nums text-text-secondary">{files[format].size}</span>
                </li>
              ))}
            </ul>
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("documentIcon.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("documentIcon.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
