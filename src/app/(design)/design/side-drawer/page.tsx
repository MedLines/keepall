import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { DrawerDemo, DrawerHeldOpen } from "./drawer-examples";

export function generateMetadata(): Metadata {
  return designMetadata("side-drawer", getTranslations("en", "SiteDesign")("sideDrawer.lede"));
}

export default function SideDrawerPage() {
  const t = getTranslations("en", "SiteDesign");
  const section = (id: "live" | "anatomy" | "header") =>
    ({ id, title: t(`sideDrawer.sections.${id}.title`), description: t(`sideDrawer.sections.${id}.description`) });

  return (
    <DesignShell slug="side-drawer" title={t("pages.sideDrawer")} lede={t("sideDrawer.lede")}>
      <DesignSection {...section("live")}>
        <ExampleGrid className="sm:grid-cols-2">
          <DesignExample label={t("sideDrawer.openRight")}><DrawerDemo side="right" /></DesignExample>
          <DesignExample label={t("sideDrawer.openLeft")}><DrawerDemo side="left" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("anatomy")}>
        <ExampleGrid>
          <DesignExample label={t("sideDrawer.heldCaption")}><DrawerHeldOpen /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("header")}>
        <ExampleGrid className="lg:grid-cols-3">
          <DesignExample label={t("sideDrawer.withDescription")}><DrawerHeldOpen body={false} className="h-44" /></DesignExample>
          <DesignExample label={t("sideDrawer.withoutDescription")}><DrawerHeldOpen body={false} description={false} className="h-44" /></DesignExample>
          <DesignExample label={t("sideDrawer.closeDisabled")}><DrawerHeldOpen body={false} closeDisabled className="h-44" /></DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignUsage
        labels={{ title: t("usage.title"), description: t("usage.description"), use: t("usage.use"), instead: t("usage.instead") }}
        use={t("sideDrawer.use")}
        instead={t("sideDrawer.instead")}
      />
    </DesignShell>
  );
}
