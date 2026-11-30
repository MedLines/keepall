import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getTranslations } from "@/i18n/server";
import { DESIGN_PAGES, designNeighbours, designPath } from "@/app/design-site";
import { DesignChrome } from "./design-chrome";
import { DesignPager } from "./design-pager";

/** A design page's title, description and canonical URL on design.keepall.app. */
export function designMetadata(slug: string, description: string): Metadata {
  const t = getTranslations("en", "SiteDesign");
  const entry = DESIGN_PAGES.find((page) => page.slug === slug);
  const title = slug && entry ? t("metaTitle", { page: t(`pages.${entry.name}`) }) : t("siteName");
  return { title, description, alternates: { canonical: designPath(slug, true) }, openGraph: { title, description, siteName: t("siteName"), url: designPath(slug, true) } };
}

/** One design page: the frame, a large heading and lede, the page's sections, then Previous and Next. */
export function DesignShell({ slug, title, lede, children }: { slug: string; title: string; lede: string; children: ReactNode }) {
  const { previous, next } = designNeighbours(slug);
  return (
    <DesignChrome current={slug}>
      <main id="design-content" className="mx-auto w-full max-w-5xl px-4 pb-16 pt-10 sm:px-8 lg:px-12 lg:pt-16">
        <h1 className="text-4xl font-semibold tracking-heading text-balance sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-md leading-relaxed text-text-secondary text-pretty">{lede}</p>
        <div className="mt-12 flex flex-col gap-16">{children}</div>
        <DesignPager previous={previous} next={next} />
      </main>
    </DesignChrome>
  );
}
