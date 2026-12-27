import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "@/i18n/server";
import { WebsitePage } from "../../website-page";
import { websitePageMetadata } from "../../website-metadata";
import { sitePath, type SiteLanguage } from "../../website-routes";
import { changelogEntriesFor } from "./content";
import type { ChangelogEntry } from "./entries";
import "./changelog.css";

/** /changelog and /fr/changelog. The route files only pick the language. */
export function changelogMetadata(lang: SiteLanguage): Metadata {
  const t = getTranslations(lang, "SiteChangelog");
  const title = t("metaTitle");
  const description = t("metaDescription");
  return {
    title,
    description,
    ...websitePageMetadata(lang, "/changelog", { title, description }),
  };
}

/** The year the month links cover. */
const monthsYear = 2026;

/** Dates in the page's language; English keeps US month-day order. */
const dateLocales: Record<SiteLanguage, string> = { en: "en-US", fr: "fr-FR", ar: "ar", es: "es" };

/** One link per month of `monthsYear`, newest first, to that month's newest entry. */
function monthLinksFor(lang: SiteLanguage, entries: ChangelogEntry[]) {
  const monthFormatter = new Intl.DateTimeFormat(dateLocales[lang], { month: "long", timeZone: "UTC" });
  const newestByMonth = new Map<string, ChangelogEntry>();
  for (const entry of entries) {
    const month = entry.date.slice(0, 7);
    if (month.startsWith(`${monthsYear}-`) && !newestByMonth.has(month)) newestByMonth.set(month, entry);
  }
  return Array.from(newestByMonth.values(), (entry) => {
    const name = monthFormatter.format(new Date(`${entry.date}T00:00:00Z`));
    return { id: entry.id, label: name.charAt(0).toLocaleUpperCase(lang) + name.slice(1) };
  });
}

/** Catalogue keys for an entry's kinds of change. */
const kindKeys = { New: "new", Improved: "improved", Fixed: "fixed" } as const satisfies Record<ChangelogEntry["sections"][number]["label"], string>;

export function ChangelogPage({ lang }: { lang: SiteLanguage }) {
  const t = getTranslations(lang, "SiteChangelog");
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
      title={t("title")}
      eyebrow={t("eyebrow")}
      description={t("description")}
    >
      <div className="kc-changelog">
        <nav className="kc-years" aria-label={t("monthsLabel")}>
          <span>{monthsYear}</span>
          {monthLinksFor(lang, changelogEntries).map((month) => <a key={month.id} href={`#${month.id}`}>{month.label}</a>)}
        </nav>
        <ol className="kc-timeline">
          {changelogEntries.map((entry, index) => {
            const date = dateFormatter.format(new Date(`${entry.date}T00:00:00Z`));
            return (
              <li key={entry.id}>
                <section id={entry.id} className="kc-entry" aria-labelledby={`${entry.id}-title`}>
                  <div className="kc-date">
                    <a href={`#${entry.id}`} aria-label={t("entryLink", { date, title: entry.title })}>
                      <time dateTime={entry.date}>{date}</time>
                    </a>
                    {index === 0 ? <span className="kc-latest">{t("latest")}</span> : null}
                  </div>
                  <div className="kc-content">
                    <h2 id={`${entry.id}-title`}>{entry.title}</h2>
                    <p className="kc-summary">{entry.summary}</p>
                    {entry.sections.map((section) => (
                      <div key={section.label} className="kc-changes" data-kind={section.label.toLowerCase()}>
                        <h3>{t(`kinds.${kindKeys[section.label]}`)}</h3>
                        <ul>
                          {section.notes.map((note) => <li key={note}>{note}</li>)}
                        </ul>
                      </div>
                    ))}
                    {entry.guides ? (
                      <nav className="kc-guides" aria-label={t("guidesLabel", { title: entry.title })}>
                        {entry.guides.map((guide) => <Link key={guide.href} href={sitePath(lang, guide.href)}>{guide.label}<span aria-hidden="true">{" ↗"}</span></Link>)}
                      </nav>
                    ) : null}
                  </div>
                </section>
              </li>
            );
          })}
        </ol>
        <aside className="kc-help">
          <p>{t("helpPrompt")}</p>
          <Link href={sitePath(lang, "/help")}>{t("helpLink")} <span aria-hidden="true">{"↗"}</span></Link>
        </aside>
      </div>
    </WebsitePage>
  );
}
