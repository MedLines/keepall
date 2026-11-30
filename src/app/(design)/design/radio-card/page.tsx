import type { Metadata } from "next";
import { RadioCard } from "@/components/ui/radio-card";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";

export function generateMetadata(): Metadata {
  return designMetadata("radio-card", getTranslations("en", "SiteDesign")("radioCard.lede"));
}

export default function RadioCardPage() {
  const t = getTranslations("en", "SiteDesign");
  const described = (label: string, detail: string) => (
    <span className="grid gap-1">
      <span>{label}</span>
      <span className="text-text-secondary">{detail}</span>
    </span>
  );
  return (
    <DesignShell slug="radio-card" title={t("pages.radioCard")} lede={t("radioCard.lede")}>
      <DesignSection id="states" title={t("radioCard.sections.states.title")} description={t("radioCard.sections.states.description")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("radioCard.examples.unchecked")}>
            <RadioCard name="radio-card-unchecked" className="w-full max-w-80">{t("radioCard.move")}</RadioCard>
          </DesignExample>
          <DesignExample label={t("radioCard.examples.checked")}>
            <RadioCard name="radio-card-checked" defaultChecked className="w-full max-w-80">{t("radioCard.keep")}</RadioCard>
          </DesignExample>
          <DesignExample label={t("radioCard.examples.disabled")}>
            <RadioCard name="radio-card-disabled" disabled className="w-full max-w-80">{t("radioCard.remove")}</RadioCard>
          </DesignExample>
          <DesignExample label={t("radioCard.examples.disabledChecked")}>
            <RadioCard name="radio-card-disabled-checked" disabled defaultChecked className="w-full max-w-80">{t("radioCard.keep")}</RadioCard>
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="with-description" title={t("radioCard.sections.withDescription.title")} description={t("radioCard.sections.withDescription.description")}>
        <ExampleGrid>
          <DesignExample label={t("radioCard.examples.described")}>
            <RadioCard name="radio-card-described" className="w-full max-w-96">{described(t("radioCard.move"), t("radioCard.moveDetail"))}</RadioCard>
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="group" title={t("radioCard.sections.group.title")} description={t("radioCard.sections.group.description")}>
        <ExampleGrid>
          <DesignExample label={t("radioCard.examples.group")}>
            <fieldset className="grid w-full max-w-96 gap-2">
              <legend className="mb-2 text-sm font-medium text-text-primary">{t("radioCard.legend")}</legend>
              <RadioCard name="radio-card-group" defaultChecked>{described(t("radioCard.keep"), t("radioCard.keepDetail"))}</RadioCard>
              <RadioCard name="radio-card-group">{described(t("radioCard.move"), t("radioCard.moveDetail"))}</RadioCard>
              <RadioCard name="radio-card-group" disabled>{described(t("radioCard.remove"), t("radioCard.removeDetail"))}</RadioCard>
            </fieldset>
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("radioCard.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("radioCard.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
