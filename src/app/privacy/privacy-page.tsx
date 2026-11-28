import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { WebsitePage } from "../website-page";
import { siteAlternates, websiteOpenGraphImage, websiteTwitterImage } from "../website-metadata";
import { sitePath, sitePathFor, type SiteLanguage } from "../website-routes";
import { privacyPolicies } from "./content";

/** /privacy and /fr/privacy. The route files only pick the language. */
export function privacyMetadata(lang: SiteLanguage): Metadata {
  const t = getTranslations(lang, "SitePrivacy");
  const title = t("metaTitle");
  const description = t("metaDescription");
  return {
    title,
    description,
    alternates: siteAlternates(lang, "/privacy"),
    openGraph: { title, description, url: sitePath(lang, "/privacy"), type: "website", images: [websiteOpenGraphImage] },
    twitter: { card: "summary_large_image", images: [websiteTwitterImage], title, description },
  };
}

export function PrivacyPage({ lang }: { lang: SiteLanguage }) {
  const t = getTranslations(lang, "SitePrivacy");
  const Policy = privacyPolicies[lang];
  return (
    <WebsitePage lang={lang} path="/privacy" title={t("title")} eyebrow={t("eyebrow")} description={t("description")}>
      <Policy path={sitePathFor(lang)} />
    </WebsitePage>
  );
}
