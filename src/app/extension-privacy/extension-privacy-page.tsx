import { ScrollPanel } from "@/components/ui/scroll-panel";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "@/i18n/server";
import { ArrowLeftIcon, LogoIcon } from "../shell-icons";
import { buttonClassName } from "@/components/ui/button";
import { websitePageMetadata } from "../website-metadata";
import { sitePath, sitePathFor, type SiteLanguage } from "../website-routes";
import { SiteLanguageLinks } from "../site-language-links";
import { extensionPrivacyPolicies } from "./content";

/** /extension-privacy and /fr/extension-privacy. The route files only pick the language. */
export function extensionPrivacyMetadata(lang: SiteLanguage): Metadata {
  const t = getTranslations(lang, "SiteExtensionPrivacy");
  const title = t("metaTitle");
  const description = t("metaDescription");
  return { title, description, ...websitePageMetadata(lang, "/extension-privacy", { title, description }) };
}

export function ExtensionPrivacyPage({ lang }: { lang: SiteLanguage }) {
  const t = getTranslations(lang, "SiteExtensionPrivacy");
  const Policy = extensionPrivacyPolicies[lang];
  return (
    <ScrollPanel role="main" className="h-dvh bg-bg-shell" viewportClassName="p-2.5" contentClassName="!grid min-h-full">
      <div className="library-panel min-h-full bg-bg-canvas px-5 py-5 sm:px-8 sm:py-7">
        <header className="mx-auto flex w-full max-w-4xl items-center">
          <Link href="/" aria-label={t("homeLabel")} className="keepall-logo-link flex min-h-11 items-center rounded-control-lg px-2 text-text-primary">
            <LogoIcon className="size-8" />
            <span className="text-lg font-medium">keepall</span>
          </Link>
          <div className="ms-auto flex">
            <SiteLanguageLinks lang={lang} path="/extension-privacy" className="flex min-h-11 items-center px-2 text-sm font-medium text-text-secondary hover:text-text-primary" />
          </div>
        </header>

        <article className="mx-auto mt-12 w-full max-w-3xl pb-16 sm:mt-16">
          <Link href="/" className={buttonClassName({ size: "none", className: "min-h-10 gap-2 px-3 text-sm font-medium justify-start" })}>
            <ArrowLeftIcon className="size-4" />
            {t("backToLibrary")}
          </Link>
          <p className="mt-7 text-xs font-medium uppercase tracking-eyebrow text-text-secondary">{t("eyebrow")}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-heading sm:text-4xl">{t("title")}</h1>
          <p className="mt-3 text-sm text-text-secondary">{t("lastUpdated")}</p>
          <p className="mt-3 text-sm text-text-secondary">
            {t.rich("intro", {
              privacy: (chunks) => <Link className="font-medium text-text-primary underline underline-offset-2" href={sitePath(lang, "/privacy")}>{chunks}</Link>,
            })}
          </p>

          <div className="mt-8 space-y-6 text-sm leading-7 text-text-secondary">
            <Policy path={sitePathFor(lang)} />
          </div>
        </article>
      </div>
    </ScrollPanel>
  );
}
