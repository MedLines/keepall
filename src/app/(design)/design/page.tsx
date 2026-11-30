import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "./design-shell";
import { IntroScene } from "./intro-scene";

export function generateMetadata(): Metadata {
  return designMetadata("", getTranslations("en", "SiteDesign")("metaDescription"));
}

export default function DesignIntroductionPage() {
  const t = getTranslations("en", "SiteDesign");
  return (
    <DesignShell slug="" title={t("siteName")} lede={t("intro.lede")}>
      <IntroScene />
    </DesignShell>
  );
}
