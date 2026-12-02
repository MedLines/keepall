import Link from "next/link";
import { getTranslations } from "@/i18n/server";
import { ArrowRightIcon } from "@/components/ui/primitives/icons";
import type { SiteLanguage } from "../../website-routes";

export function HeroSupportingCopy({ lang }: { lang: SiteLanguage }) {
  const t = getTranslations(lang, "AboutHero");
  return <>
    <p className="ka-lede ka-hero-description">
      {t.rich("description", { br: () => <br className="ka-desktop-break" /> })}
    </p>
    <div className="ka-hero-actions">
      <Link href="/" className="ka-button">{t("startLibrary")} <ArrowRightIcon /></Link>
      <p className="ka-fine-print">{t("finePrint")}</p>
    </div>
  </>;
}
