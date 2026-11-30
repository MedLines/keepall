import type { Metadata } from "next";
import { CopyIcon, DeleteIcon, DownloadIcon, EditIcon, PinIcon } from "@/components/ui/icons";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { MenuSpecimen } from "../overlay-specimens";
import { MenuDemo } from "./menu-demo";

export function generateMetadata(): Metadata {
  return designMetadata("menu", getTranslations("en", "SiteDesign")("menu.lede"));
}

export default function MenuPage() {
  const t = getTranslations("en", "SiteDesign");
  const edit = { icon: <EditIcon />, label: t("menu.edit") };
  const trash = { icon: <DeleteIcon />, label: t("menu.moveToTrash"), tone: "danger" as const };
  return (
    <DesignShell slug="menu" title={t("pages.menu")} lede={t("menu.lede")}>
      <DesignSection id="try-it" title={t("componentGuide.tryIt")} description={t("menu.sections.tryIt")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("menu.examples.iconTrigger")}><MenuDemo trigger="icon" /></DesignExample>
          <DesignExample label={t("menu.examples.textTrigger")}><MenuDemo trigger="text" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="anatomy" title={t("componentGuide.anatomy")} description={t("menu.sections.anatomy")}>
        <ExampleGrid>
          <DesignExample label={t("menu.examples.highlighted")}>
            <MenuSpecimen className="max-w-56" items={[
              edit,
              { icon: <PinIcon />, label: t("menu.pin"), highlighted: true },
              { icon: <CopyIcon />, label: t("menu.copyLink") },
              { icon: <DownloadIcon />, label: t("menu.download") },
              { ...trash, separated: true },
            ]} />
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="items" title={t("menu.sections.items.title")} description={t("menu.sections.items.description")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("menu.examples.default")}><MenuSpecimen className="max-w-56" items={[edit]} /></DesignExample>
          <DesignExample label={t("menu.examples.highlighted")}><MenuSpecimen className="max-w-56" items={[{ ...edit, highlighted: true }]} /></DesignExample>
          <DesignExample label={t("menu.examples.danger")}><MenuSpecimen className="max-w-56" items={[trash]} /></DesignExample>
          <DesignExample label={t("menu.examples.dangerHighlighted")}><MenuSpecimen className="max-w-56" items={[{ ...trash, highlighted: true }]} /></DesignExample>
          <DesignExample label={t("menu.examples.twoLines")} className="sm:col-span-2">
            <MenuSpecimen className="max-w-64" items={[{ label: t("menu.recentlyAdded"), detail: t("menu.recentlyAddedDetail") }]} />
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("menu.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("menu.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
