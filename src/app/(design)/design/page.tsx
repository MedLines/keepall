import type { Metadata } from "next";
import { DesignShell, designMetadata } from "./design-shell";
import { IntroScene } from "./intro-scene";
import { getDesignTranslations } from "@/i18n/design";

export function generateMetadata(): Metadata {
  return designMetadata("", getDesignTranslations()("metaDescription"));
}

export default function DesignIntroductionPage() {
  const t = getDesignTranslations();
  return (
    <DesignShell slug="" title={t("siteName")} lede={t("intro.lede")}>
      <IntroScene />
    </DesignShell>
  );
}
