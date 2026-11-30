import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { SelectSpecimen, SortSelect } from "./sort-select";

export function generateMetadata(): Metadata {
  return designMetadata("select", getTranslations("en", "SiteDesign")("select.lede"));
}

export default function SelectPage() {
  const t = getTranslations("en", "SiteDesign");
  const section = (id: "open" | "sizes" | "states") =>
    ({ id, title: t(`select.sections.${id}.title`), description: t(`select.sections.${id}.description`) });

  return (
    <DesignShell slug="select" title={t("pages.select")} lede={t("select.lede")}>
      <DesignSection {...section("open")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("select.live")} className="min-h-64">
            <SortSelect />
          </DesignExample>
          <DesignExample label={t("select.openLook")}>
            <SelectSpecimen />
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("sizes")}>
        <ExampleGrid className="lg:grid-cols-3">
          {(["sm", "md", "lg"] as const).map((size) => (
            <DesignExample key={size} label={t(`select.${size}`)}>
              <SortSelect size={size} />
            </DesignExample>
          ))}
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("states")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("select.chosen")}>
            <SortSelect defaultValue="title" />
          </DesignExample>
          <DesignExample label={t("select.disabled")}>
            <SortSelect disabled />
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignUsage
        labels={{ title: t("usage.title"), description: t("usage.description"), use: t("usage.use"), instead: t("usage.instead") }}
        use={t("select.use")}
        instead={t("select.instead")}
      />
    </DesignShell>
  );
}
