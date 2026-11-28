import type { Metadata } from "next";
import { WebsitePage } from "../website-page";
import { siteAlternates, websiteOpenGraphImage, websiteTwitterImage } from "../website-metadata";
import { sitePath, sitePathFor, type SiteLanguage } from "../website-routes";
import { privacyPolicies } from "./content";

/** /privacy and /fr/privacy. The route files only pick the language. */
export function privacyMetadata(lang: SiteLanguage): Metadata {
  return {
    title: "Privacy · Keepall",
    description: "How Keepall stores your local library, uses network services, and handles backups and browser storage.",
    alternates: siteAlternates(lang, "/privacy"),
    openGraph: {
      title: "Privacy · Keepall",
      description: "How Keepall stores your local library, uses network services, and handles backups and browser storage.",
      url: sitePath(lang, "/privacy"),
      type: "website",
      images: [websiteOpenGraphImage],
    },
    twitter: {
      card: "summary_large_image",
      images: [websiteTwitterImage],
      title: "Privacy · Keepall",
      description: "How Keepall stores your local library, uses network services, and handles backups and browser storage.",
    },
  };
}

export function PrivacyPage({ lang }: { lang: SiteLanguage }) {
  const Policy = privacyPolicies[lang];
  return (
    <WebsitePage
      lang={lang}
      path="/privacy"
      title="Privacy"
      eyebrow="Your data"
      description="Your library lives in your browser. Here is what stays on this device, what uses the internet, and how to keep a recovery copy."
    >
      <Policy path={sitePathFor(lang)} />
    </WebsitePage>
  );
}
