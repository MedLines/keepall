import type { Metadata } from "next";
import { CopyIcon, DeleteIcon, ExternalLinkIcon, PinIcon } from "@/components/ui/icons";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { MenuSpecimen } from "../overlay-specimens";
import { ContextMenuDemo } from "./context-menu-demo";

export function generateMetadata(): Metadata {
  return designMetadata("context-menu", getTranslations("en", "SiteDesign")("contextMenu.lede"));
}

export default function ContextMenuPage() {
  const t = getTranslations("en", "SiteDesign");
  return (
    <DesignShell slug="context-menu" title={t("pages.contextMenu")} lede={t("contextMenu.lede")}>
      <DesignSection id="try-it" title={t("componentGuide.tryIt")} description={t("contextMenu.sections.tryIt")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("contextMenu.examples.target")}><ContextMenuDemo /></DesignExample>
          <DesignExample label={t("contextMenu.examples.open")}>
            <MenuSpecimen className="max-w-56" items={[
              { icon: <ExternalLinkIcon />, label: t("contextMenu.open") },
              { icon: <CopyIcon />, label: t("contextMenu.copyLink"), highlighted: true },
              { icon: <PinIcon />, label: t("contextMenu.pin") },
              { icon: <DeleteIcon />, label: t("contextMenu.moveToTrash"), tone: "danger", separated: true },
            ]} />
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="anatomy" title={t("componentGuide.anatomy")} description={t("contextMenu.sections.anatomy")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("menu.examples.default")}>
            <MenuSpecimen className="max-w-56" items={[
              { icon: <ExternalLinkIcon />, label: t("contextMenu.open") },
              { icon: <CopyIcon />, label: t("contextMenu.copyLink") },
            ]} />
          </DesignExample>
          <DesignExample label={t("menu.examples.dangerHighlighted")}>
            <MenuSpecimen className="max-w-56" items={[
              { icon: <PinIcon />, label: t("contextMenu.pin") },
              { icon: <DeleteIcon />, label: t("contextMenu.moveToTrash"), tone: "danger", highlighted: true, separated: true },
            ]} />
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("componentGuide.usage")} description={t("componentGuide.usageDescription")}>
        <DesignUsage useLabel={t("componentGuide.useFor")} use={t("contextMenu.use")} insteadLabel={t("componentGuide.useInstead")} instead={t("contextMenu.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
