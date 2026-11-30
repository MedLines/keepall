import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { SegmentedExample } from "./segmented-example";

export function generateMetadata(): Metadata {
  return designMetadata("segmented-control", getTranslations("en", "SiteDesign")("segmentedControl.lede"));
}

/** The preview toolbar's control height (library-content.css): 36px, the md button height. */
const VIEWER_SIZE = "[--viewer-control-size:--spacing(9)]";

export default function SegmentedControlPage() {
  const t = getTranslations("en", "SiteDesign");
  const section = (id: "variants" | "sizes" | "states") =>
    ({ id, title: t(`segmentedControl.sections.${id}.title`), description: t(`segmentedControl.sections.${id}.description`) });

  return (
    <DesignShell slug="segmented-control" title={t("pages.segmentedControl")} lede={t("segmentedControl.lede")}>
      <DesignSection {...section("variants")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("segmentedControl.icon")}>
            <SegmentedExample kind="layout" />
          </DesignExample>
          <DesignExample label={t("segmentedControl.text")}>
            <SegmentedExample kind="format" className="w-64" />
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("sizes")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("segmentedControl.lg")}>
            <SegmentedExample kind="layout" />
            <SegmentedExample kind="mode" className="w-56" />
          </DesignExample>
          <DesignExample label={t("segmentedControl.md")}>
            <SegmentedExample kind="mode" className={`w-56 ${VIEWER_SIZE}`} />
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("states")}>
        <ExampleGrid className="sm:grid-cols-3">
          <DesignExample label={t("segmentedControl.start")}>
            <SegmentedExample kind="format" className="w-60" />
          </DesignExample>
          <DesignExample label={t("segmentedControl.end")}>
            <SegmentedExample kind="format" end className="w-60" />
          </DesignExample>
          <DesignExample label={t("segmentedControl.disabled")}>
            <SegmentedExample kind="format" disabled className="w-60" />
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignUsage
        labels={{ title: t("usage.title"), description: t("usage.description"), use: t("usage.use"), instead: t("usage.instead") }}
        use={t("segmentedControl.use")}
        instead={t("segmentedControl.instead")}
      />
    </DesignShell>
  );
}
