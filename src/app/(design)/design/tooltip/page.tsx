import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { ContentTooltip, TooltipSpecimen, TooltipToolbar } from "./tooltip-examples";

export function generateMetadata(): Metadata {
  return designMetadata("tooltip", getTranslations("en", "SiteDesign")("tooltip.lede"));
}

const SIDES = { bottom: "bottom", top: "top", "inline-start": "inlineStart", "inline-end": "inlineEnd" } as const;
/** The content kind the placement examples show (a name), not interface text. */
const NAME = "name" as const;
const CONTENTS = { name: "name", shortcut: "shortcut", long: "sentence" } as const;

export default function TooltipPage() {
  const t = getTranslations("en", "SiteDesign");
  const section = (id: "placement" | "anatomy" | "content" | "group") =>
    ({ id, title: t(`tooltip.sections.${id}.title`), description: t(`tooltip.sections.${id}.description`) });

  return (
    <DesignShell slug="tooltip" title={t("pages.tooltip")} lede={t("tooltip.lede")}>
      <DesignSection {...section("placement")}>
        <ExampleGrid className="grid-cols-2 lg:grid-cols-4">
          {(Object.keys(SIDES) as Array<keyof typeof SIDES>).map((side) => (
            <DesignExample key={side} label={t(`tooltip.${SIDES[side]}`)}><TooltipSpecimen content={NAME} side={side} /></DesignExample>
          ))}
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("anatomy")}>
        <ExampleGrid className="sm:grid-cols-3">
          {(Object.keys(CONTENTS) as Array<keyof typeof CONTENTS>).map((content) => (
            <DesignExample key={content} label={t(`tooltip.${CONTENTS[content]}`)}><TooltipSpecimen content={content} /></DesignExample>
          ))}
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("content")}>
        <ExampleGrid className="sm:grid-cols-3">
          {(Object.keys(CONTENTS) as Array<keyof typeof CONTENTS>).map((content) => (
            <DesignExample key={content} label={t(`tooltip.${CONTENTS[content]}`)}><ContentTooltip content={content} /></DesignExample>
          ))}
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("group")}>
        <ExampleGrid>
          <DesignExample label={t("tooltip.toolbar")}><TooltipToolbar /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignUsage
        labels={{ title: t("usage.title"), description: t("usage.description"), use: t("usage.use"), instead: t("usage.instead") }}
        use={t("tooltip.use")}
        instead={t("tooltip.instead")}
      />
    </DesignShell>
  );
}
