import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { SettingsTabs } from "./settings-tabs";

export function generateMetadata(): Metadata {
  return designMetadata("tabs", getTranslations("en", "SiteDesign")("tabs.lede"));
}

export default function TabsPage() {
  const t = getTranslations("en", "SiteDesign");
  const section = (id: "horizontal" | "vertical" | "textOnly") =>
    ({ id, title: t(`tabs.sections.${id}.title`), description: t(`tabs.sections.${id}.description`) });

  return (
    <DesignShell slug="tabs" title={t("pages.tabs")} lede={t("tabs.lede")}>
      {(["horizontal", "vertical", "textOnly"] as const).map((id) => (
        <DesignSection key={id} {...section(id)}>
          <ExampleGrid>
            <DesignExample label={t(`tabs.sections.${id}.title`)}>
              <SettingsTabs orientation={id === "vertical" ? "vertical" : "horizontal"} icons={id !== "textOnly"} />
            </DesignExample>
          </ExampleGrid>
        </DesignSection>
      ))}

      <DesignUsage
        labels={{ title: t("usage.title"), description: t("usage.description"), use: t("usage.use"), instead: t("usage.instead") }}
        use={t("tabs.use")}
        instead={t("tabs.instead")}
      />
    </DesignShell>
  );
}
