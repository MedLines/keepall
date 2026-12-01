import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { WebsitePage } from "../../website-page";
import { websitePageMetadata } from "../../website-metadata";
import type { SiteLanguage } from "../../website-routes";
import { groupByLicense, licenseAnchor, readThirdPartyNotices, type ThirdPartyNotice } from "./third-party";
import "./licenses.css";

const KEEPALL_LICENSE_URL = "https://github.com/MedLines/keepall/blob/main/LICENSE";

/** /licenses and /fr/licenses. The route files only pick the language. */
export function licensesMetadata(lang: SiteLanguage): Metadata {
  const t = getTranslations(lang, "SiteLicenses");
  const title = t("metaTitle");
  const description = t("metaDescription");
  return {
    title,
    description,
    ...websitePageMetadata(lang, "/licenses", { title, description }),
  };
}

export function LicensesPage({ lang }: { lang: SiteLanguage }) {
  const t = getTranslations(lang, "SiteLicenses");
  const { packages, assets } = readThirdPartyNotices();
  const groups = groupByLicense([...packages, ...assets]);
  return (
    <WebsitePage lang={lang} path="/licenses" title={t("title")} eyebrow={t("eyebrow")} description={t("description")}>
      <section aria-labelledby="licenses-overview-title">
        <h2 id="licenses-overview-title" className="sr-only">{t("licensesNav")}</h2>
        <p>{t.rich("ownLicense", { license: (chunks) => <a href={KEEPALL_LICENSE_URL}>{chunks}</a> })}</p>
        <p>{t("summary", { packages: packages.length, files: assets.length, licenses: groups.length })}</p>
        <nav aria-label={t("licensesNav")}>
          <ul className="kl-index">
            {groups.map(({ license, items }) => (
              <li key={license}>
                <a href={`#${licenseAnchor(license)}`}><span dir="ltr">{license}</span><span>{t("groupCount", { count: items.length })}</span></a>
              </li>
            ))}
          </ul>
        </nav>
      </section>
      {groups.map(({ license, items }) => (
        <section key={license} id={licenseAnchor(license)} aria-labelledby={`${licenseAnchor(license)}-title`}>
          <h2 id={`${licenseAnchor(license)}-title`}><span dir="ltr">{license}</span></h2>
          <p className="kl-count">{t("groupCount", { count: items.length })}</p>
          <ul className="kl-list">
            {items.map((notice) => <li key={`${notice.name}@${notice.version}`}><NoticeEntry notice={notice} lang={lang} /></li>)}
          </ul>
        </section>
      ))}
    </WebsitePage>
  );
}

/** One package: its name and version as a disclosure, opening to its link, licence and NOTICE texts. */
function NoticeEntry({ notice, lang }: { notice: ThirdPartyNotice; lang: SiteLanguage }) {
  const t = getTranslations(lang, "SiteLicenses");
  return (
    <details className="kl-entry">
      <summary>
        <span className="kl-name" dir="ltr">{notice.name}</span>
        {notice.version ? <span className="kl-version">{t("version", { version: notice.version })}</span> : null}
        <span className="kl-toggle" aria-hidden="true">+</span>
      </summary>
      <div className="kl-entry-body">
        <a href={notice.url} className="kl-link" rel="noreferrer">{t("projectPage")}</a>
        <h3>{t("licenseText")}</h3>
        <pre dir="ltr" lang="en">{notice.licenseText}</pre>
        {notice.noticeText ? <><h3>{t("noticeText")}</h3><pre dir="ltr" lang="en">{notice.noticeText}</pre></> : null}
      </div>
    </details>
  );
}
