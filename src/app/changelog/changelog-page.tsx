import type { Metadata } from "next";
import Link from "next/link";
import { WebsitePage } from "../website-page";
import { siteAlternates, websiteOpenGraphImage, websiteTwitterImage } from "../website-metadata";
import { sitePath, type SiteLanguage } from "../website-routes";
import { changelogEntriesFor } from "./content";
import "./changelog.css";

const description = "New features, useful improvements, and fixes to Keepall, from offline reading and image tools to imports and backups.";

/** /changelog and /fr/changelog. The route files only pick the language. */
export function changelogMetadata(lang: SiteLanguage): Metadata {
  return {
    title: "Changelog · Keepall",
    description,
    alternates: siteAlternates(lang, "/changelog"),
    openGraph: {
      title: "Changelog · Keepall",
      description,
      url: sitePath(lang, "/changelog"),
      type: "website",
      images: [websiteOpenGraphImage],
    },
    twitter: {
      card: "summary_large_image",
      images: [websiteTwitterImage],
      title: "Changelog · Keepall",
      description,
    },
  };
}

/** Dates in the page's language; English keeps US month-day order. */
const dateLocales: Record<SiteLanguage, string> = { en: "en-US", fr: "fr-FR" };

export function ChangelogPage({ lang }: { lang: SiteLanguage }) {
  const changelogEntries = changelogEntriesFor(lang);
  const dateFormatter = new Intl.DateTimeFormat(dateLocales[lang], {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  return (
    <WebsitePage
      lang={lang}
      path="/changelog"
      title="Changelog"
      eyebrow="Keepall updates"
      description="New features, useful improvements, and fixes. Here's what's changed in your library."
    >
      <div className="kc-changelog">
        <nav className="kc-years" aria-label="Changelog months">
          <span>2026</span>
          <a href="#2026-10-19-trash-undo-and-untitled-notes">October</a>
          <a href="#2026-09-30-organize-and-restore">September</a>
          <a href="#2026-08-28-bookmarks-and-image-folders">August</a>
        </nav>
        <ol className="kc-timeline">
          {changelogEntries.map((entry, index) => {
            const date = dateFormatter.format(new Date(`${entry.date}T00:00:00Z`));
            return (
              <li key={entry.id}>
                <section id={entry.id} className="kc-entry" aria-labelledby={`${entry.id}-title`}>
                  <div className="kc-date">
                    <a href={`#${entry.id}`} aria-label={`Link to ${date}: ${entry.title}`}>
                      <time dateTime={entry.date}>{date}</time>
                    </a>
                    {index === 0 ? <span className="kc-latest">Latest update</span> : null}
                  </div>
                  <div className="kc-content">
                    <h2 id={`${entry.id}-title`}>{entry.title}</h2>
                    <p className="kc-summary">{entry.summary}</p>
                    {entry.sections.map((section) => (
                      <div key={section.label} className="kc-changes" data-kind={section.label.toLowerCase()}>
                        <h3>{section.label}</h3>
                        <ul>
                          {section.notes.map((note) => <li key={note}>{note}</li>)}
                        </ul>
                      </div>
                    ))}
                    {entry.guides ? (
                      <nav className="kc-guides" aria-label={`Help for ${entry.title}`}>
                        {entry.guides.map((guide) => <Link key={guide.href} href={sitePath(lang, guide.href)}>{guide.label}<span aria-hidden="true"> ↗</span></Link>)}
                      </nav>
                    ) : null}
                  </div>
                </section>
              </li>
            );
          })}
        </ol>
        <aside className="kc-help">
          <p>Looking for the steps?</p>
          <Link href={sitePath(lang, "/help")}>Explore the Help guides <span aria-hidden="true">↗</span></Link>
        </aside>
      </div>
    </WebsitePage>
  );
}
