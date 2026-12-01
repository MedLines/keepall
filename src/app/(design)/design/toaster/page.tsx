import type { Metadata } from "next";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { SentToastButton, ToastsHeldOpen, UnusedToastButtons } from "./toast-examples";
import { getDesignTranslations } from "@/i18n/design";

export function generateMetadata(): Metadata {
  return designMetadata("toaster", getDesignTranslations()("toaster.lede"));
}

export default function ToasterPage() {
  const t = getDesignTranslations();
  const section = (id: "live" | "held") =>
    ({ id, title: t(`toaster.sections.${id}.title`), description: t(`toaster.sections.${id}.description`) });

  return (
    <DesignShell slug="toaster" title={t("pages.toaster")} lede={t("toaster.lede")}>
      <DesignSection {...section("live")}>
        <ExampleGrid>
          <DesignExample label={t("toaster.captions.live")}><SentToastButton /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("held")}>
        <ExampleGrid>
          <DesignExample label={t("toaster.captions.held")}><ToastsHeldOpen /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="unused" title={t("unused.title")} description={t("unused.description")}>
        <ExampleGrid>
          <DesignExample label={t("toaster.captions.unused")}><UnusedToastButtons /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("usage.title")} description={t("usage.description")}>
        <DesignUsage useLabel={t("usage.use")} use={t("toaster.use")} insteadLabel={t("usage.instead")} instead={t("toaster.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
