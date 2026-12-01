import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { ColumnsMenu, SmallSelect, SortMenu, SortMenuHeldOpen, TypeFilter } from "./select-examples";

export function generateMetadata(): Metadata {
  return designMetadata("select", getTranslations("en", "SiteDesign")("select.lede"));
}

export default function SelectPage() {
  const t = getTranslations("en", "SiteDesign");
  const caption = (id: "sort" | "columns" | "typeFilter" | "held" | "sm") => t(`select.captions.${id}`);
  return (
    <DesignShell slug="select" title={t("pages.select")} lede={t("select.lede")}>
      <DesignSection id="inApp" title={t("select.sections.inApp.title")} description={t("select.sections.inApp.description")}>
        <ExampleGrid className="grid-cols-3">
          <DesignExample label={caption("sort")}><SortMenu /></DesignExample>
          <DesignExample label={caption("columns")}><ColumnsMenu /></DesignExample>
          <DesignExample label={caption("typeFilter")}><TypeFilter /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="held" title={t("select.sections.held.title")} description={t("select.sections.held.description")}>
        <ExampleGrid>
          <DesignExample label={caption("held")}><SortMenuHeldOpen /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="unused" title={t("unused.title")} description={t("unused.description")}>
        <ExampleGrid>
          <DesignExample label={caption("sm")}><SmallSelect /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("usage.title")} description={t("usage.description")}>
        <DesignUsage useLabel={t("usage.use")} use={t("select.use")} insteadLabel={t("usage.instead")} instead={t("select.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
