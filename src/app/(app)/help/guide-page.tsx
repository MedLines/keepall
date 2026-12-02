import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations } from "@/i18n/server";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/ui/primitives/icons";
import { websitePageMetadata } from "../../website-metadata";
import { sitePath, type SiteLanguage } from "../../website-routes";
import { getGuide, guidesFor } from "./content";
import { guideGroups } from "./guides";
import { GuideFigure } from "./guide-visual";
import { HelpShell } from "./help-shell";
import { ScrollArea } from "@/components/ui/primitives/scroll-area";
import { ScrollPanel } from "@/components/ui/primitives/scroll-panel";

/** /help/[slug] and /fr/help/[slug]. The route files only pick the language. */
export function guideStaticParams(lang: SiteLanguage) {
  return guidesFor(lang).map(({ slug }) => ({ slug }));
}

export function guideMetadata(lang: SiteLanguage, slug: string): Metadata {
  const guide = getGuide(lang, slug);
  const t = getTranslations(lang, "SiteHelp");
  if (!guide) return {};
  const title = t("guideMetaTitle", { title: guide.title });
  const description = guide.summary;
  return { title, description, ...websitePageMetadata(lang, `/help/${guide.slug}`, { title, description }) };
}

export function GuidePage({ lang, slug }: { lang: SiteLanguage; slug: string }) {
  const guide = getGuide(lang, slug);
  if (!guide) notFound();
  const t = getTranslations(lang, "SiteHelp");
  const path = (href: string) => sitePath(lang, href);
  const guideOrder: readonly string[] = guideGroups.flatMap(group => group.slugs);
  const next = getGuide(lang, guideOrder[(guideOrder.indexOf(guide.slug) + 1) % guideOrder.length])!;
  return <HelpShell lang={lang} path={`/help/${guide.slug}`}>
    <div className="kh-guide-layout">
      <aside className="kh-sidebar">
        <ScrollPanel viewportClassName="kh-sidebar-viewport scroll-fade">
          <Link href={path("/help")} className="kh-back"><ArrowLeftIcon />{t("allGuides")}</Link>
          <nav aria-label={t("onThisPage")}>
            <p className="kh-eyebrow">{t("inThisGuide")}</p>
            <ScrollArea orientation="horizontal" className="kh-section-scroll" viewportClassName="scroll-fade-x">
              <ol>{guide.sections.map((section, index) => <li key={section.id}><a href={`#${section.id}`}><span>{String(index + 1).padStart(2, "0")}</span>{section.title}</a></li>)}</ol>
            </ScrollArea>
          </nav>
          <Link href={path("/help")} className="kh-all-guides">{t("browseAllGuides")} <ArrowRightIcon /></Link>
        </ScrollPanel>
      </aside>
      <article className="kh-article">
        <header className="kh-article-heading"><span className="ka-pill">{guide.category}</span><span className="kh-read-time">{guide.minutes}</span><h1>{guide.title}</h1><p>{guide.summary}</p></header>
        <div className="kh-article-body">{guide.sections.map((section, index) => <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`}>
          <div className="kh-section-heading"><span>{String(index + 1).padStart(2, "0")}</span><h2 id={`${section.id}-title`}>{section.title}</h2></div>
          {section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          {!!section.steps?.length && <ol className="kh-steps">{section.steps.map(step => <li key={step}>{step}</li>)}</ol>}
          {section.visual && <GuideFigure lang={lang} visual={section.visual} />}
          {section.note && <p className="kh-note">{section.note}</p>}
          {section.images && <div>{section.images.map(image => <figure className="kh-figure" key={image.src}><Image src={image.src} width={image.width} height={image.height} alt={image.alt} sizes="(max-width: 800px) 90vw, 740px" /><figcaption>{image.caption}</figcaption></figure>)}</div>}
          {section.links && <div className="kh-section-links">{section.links.map(link => <Link key={link.href} href={path(link.href)}>{link.label}<ArrowRightIcon /></Link>)}</div>}
        </section>)}</div>
        {guide.action && <Link href={path(guide.action.href)} className="ka-button kh-article-action">{guide.action.label}<ArrowRightIcon /></Link>}
        <Link href={path(`/help/${next.slug}`)} className="kh-next-guide"><div><span className="kh-eyebrow">{t("nextGuide")}</span><strong>{next.title}</strong></div><ArrowRightIcon /></Link>
      </article>
    </div>
  </HelpShell>;
}
