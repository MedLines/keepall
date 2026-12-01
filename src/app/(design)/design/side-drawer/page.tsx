import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { OrganizerDrawerDemo, DrawerHeldOpen } from "./drawer-examples";

export function generateMetadata(): Metadata {
  return designMetadata("side-drawer", getTranslations("en", "SiteDesign")("sideDrawer.lede"));
}

export default function SideDrawerPage() {
  const t = getTranslations("en", "SiteDesign");
  const section = (id: "live" | "held") =>
    ({ id, title: t(`sideDrawer.sections.${id}.title`), description: t(`sideDrawer.sections.${id}.description`) });
  const caption = (id: "right" | "left" | "held" | "saving") => t(`sideDrawer.captions.${id}`);

  return (
    <DesignShell slug="side-drawer" title={t("pages.sideDrawer")} lede={t("sideDrawer.lede")}>
      <DesignSection {...section("live")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={caption("right")}><OrganizerDrawerDemo side="right" /></DesignExample>
          <DesignExample label={caption("left")}><OrganizerDrawerDemo side="left" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("held")}>
        <ExampleGrid className="lg:grid-cols-2">
          <DesignExample label={caption("held")}><DrawerHeldOpen /></DesignExample>
          <DesignExample label={caption("saving")}><DrawerHeldOpen disabled /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("usage.title")} description={t("usage.description")}>
        <DesignUsage useLabel={t("usage.use")} use={t("sideDrawer.use")} insteadLabel={t("usage.instead")} instead={t("sideDrawer.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
