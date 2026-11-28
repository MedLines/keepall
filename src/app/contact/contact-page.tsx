import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "@/i18n/server";
import { WebsitePage } from "../website-page";
import { siteAlternates, websiteOpenGraphImage, websiteTwitterImage } from "../website-metadata";
import { sitePath, type SiteLanguage } from "../website-routes";
import { ContactForm } from "./contact-form";
import "./contact.css";

/** /contact and /fr/contact. The route files only pick the language. */
export function contactMetadata(lang: SiteLanguage): Metadata {
  const t = getTranslations(lang, "SiteContact");
  const title = t("metaTitle");
  const description = t("metaDescription");
  return {
    title,
    description,
    alternates: siteAlternates(lang, "/contact"),
    openGraph: { title, description, url: sitePath(lang, "/contact"), type: "website", images: [websiteOpenGraphImage] },
    twitter: { card: "summary_large_image", images: [websiteTwitterImage], title, description },
  };
}

export function ContactPage({ lang }: { lang: SiteLanguage }) {
  const t = getTranslations(lang, "SiteContact");
  return (
    <WebsitePage lang={lang} path="/contact" title={t("title")} eyebrow={t("eyebrow")} description={t("description")}>
      <section aria-labelledby="support-title">
        <h2 id="support-title">{t("supportTitle")}</h2>
        <p>{t.rich("supportBody", { help: (chunks) => <Link href={sitePath(lang, "/help")}>{chunks}</Link> })}</p>
        <ContactForm />
      </section>
      <section aria-labelledby="storage-help-title">
        <h2 id="storage-help-title">{t("missingTitle")}</h2>
        <p>{t.rich("missingBody", { backup: (chunks) => <Link href={sitePath(lang, "/help/storage-and-backups")}>{chunks}</Link> })}</p>
        <p>{t("missingSupport")}</p>
      </section>
    </WebsitePage>
  );
}
