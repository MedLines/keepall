import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { ToastButtons, ToastsHeldOpen } from "./toast-examples";

export function generateMetadata(): Metadata {
  return designMetadata("toaster", getTranslations("en", "SiteDesign")("toaster.lede"));
}

export default function ToasterPage() {
  const t = getTranslations("en", "SiteDesign");
  const section = (id: "live" | "anatomy") =>
    ({ id, title: t(`toaster.sections.${id}.title`), description: t(`toaster.sections.${id}.description`) });

  return (
    <DesignShell slug="toaster" title={t("pages.toaster")} lede={t("toaster.lede")}>
      <DesignSection {...section("live")}>
        <ExampleGrid>
          <DesignExample label={t("toaster.liveCaption")}><ToastButtons /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("anatomy")}>
        <ExampleGrid>
          <DesignExample label={t("toaster.heldCaption")}><ToastsHeldOpen /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignUsage
        labels={{ title: t("usage.title"), description: t("usage.description"), use: t("usage.use"), instead: t("usage.instead") }}
        use={t("toaster.use")}
        instead={t("toaster.instead")}
      />
    </DesignShell>
  );
}
