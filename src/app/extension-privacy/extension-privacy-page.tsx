import { ScrollPanel } from "@/components/ui/scroll-panel";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon, LogoIcon } from "../shell-icons";
import { buttonClassName } from "@/components/ui/button";
import { siteAlternates } from "../website-metadata";
import { sitePath, sitePathFor, type SiteLanguage } from "../website-routes";
import { extensionPrivacyPolicies } from "./content";

/** /extension-privacy and /fr/extension-privacy. The route files only pick the language. */
export function extensionPrivacyMetadata(lang: SiteLanguage): Metadata {
  return {
    title: "Keepall Capture privacy · Keepall",
    description: "How the Keepall Capture Chrome extension handles saved links, notes, images, and local files.",
    alternates: siteAlternates(lang, "/extension-privacy"),
  };
}

export function ExtensionPrivacyPage({ lang }: { lang: SiteLanguage }) {
  const Policy = extensionPrivacyPolicies[lang];
  return (
    <ScrollPanel role="main" className="h-dvh bg-bg-shell" viewportClassName="p-2.5" contentClassName="!grid min-h-full">
      <div className="library-panel min-h-full bg-bg-canvas px-5 py-5 sm:px-8 sm:py-7">
        <header className="mx-auto flex w-full max-w-4xl items-center">
          <Link href="/" aria-label="Keepall home" className="keepall-logo-link flex min-h-11 items-center rounded-control-lg px-2 text-text-primary">
            <LogoIcon className="size-8" />
            <span className="text-lg font-medium">keepall</span>
          </Link>
        </header>

        <article className="mx-auto mt-12 w-full max-w-3xl pb-16 sm:mt-16">
          <Link href="/" className={buttonClassName({ size: "none", className: "min-h-10 gap-2 px-3 text-sm font-medium justify-start" })}>
            <ArrowLeftIcon className="size-4" />
            Back to library
          </Link>
          <p className="mt-7 text-xs font-medium uppercase tracking-eyebrow text-text-secondary">Keepall Capture</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-heading sm:text-4xl">Privacy</h1>
          <p className="mt-3 text-sm text-text-secondary">Last updated November 21, 2026</p>
          <p className="mt-3 text-sm text-text-secondary">This page covers the Chrome extension. Read <Link className="font-medium text-text-primary underline underline-offset-2" href={sitePath(lang, "/privacy")}>Keepall&apos;s app-wide privacy page</Link> for browser storage, network requests, and backups.</p>

          <div className="mt-8 space-y-6 text-sm leading-7 text-text-secondary">
            <Policy path={sitePathFor(lang)} />
          </div>
        </article>
      </div>
    </ScrollPanel>
  );
}
