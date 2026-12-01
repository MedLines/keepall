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
  const { texts, packages, assets } = readThirdPartyNotices();
  const groups = groupByLicense([...packages, ...assets]);
  return (
    <WebsitePage lang={lang} path="/licenses" title={t("title")} eyebrow={t("eyebrow")} description={t("description")}>
      <section aria-labelledby="licenses-overview-title">
        <h2 id="licenses-overview-title" className="sr-only">{t("licensesNav")}</h2>
        <p>{t.rich("ownLicense", { license: (chunks) => <a href={KEEPALL_LICENSE_URL}>{chunks}</a> })}</p>
        <p>{t("summary", { packages: packages.length, files: assets.length, licenses: groups.length })}</p>
        <nav aria-label={t("licensesNav")}>
          <ul className="kl-index">
            {groups.map(({ license, count }) => (
              <li key={license}>
                <a href={`#${licenseAnchor(license)}`}><span dir="ltr">{license}</span><span>{t("groupCount", { count })}</span></a>
              </li>
            ))}
          </ul>
        </nav>
      </section>
      {groups.map(({ license, clusters, count }) => (
        <section key={license} id={licenseAnchor(license)} aria-labelledby={`${licenseAnchor(license)}-title`}>
          <h2 id={`${licenseAnchor(license)}-title`}><span dir="ltr">{license}</span></h2>
          <p className="kl-count">{t("groupCount", { count })}</p>
          <ul className="kl-list">
            {clusters.map((cluster) => (
              <li key={`${cluster[0].name}@${cluster[0].version}`} className="kl-cluster">
                <NoticeCluster cluster={cluster} texts={texts} lang={lang} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </WebsitePage>
  );
}

/**
 * Entries that share one licence text: each name links to its project, then one disclosure holds the
 * licence and NOTICE texts they have in common.
 */
function NoticeCluster({ cluster, texts, lang }: { cluster: ThirdPartyNotice[]; texts: string[]; lang: SiteLanguage }) {
  const t = getTranslations(lang, "SiteLicenses");
  const { licenseText, noticeText } = cluster[0];
  return (
    <>
      <ul className="kl-packages">
        {cluster.map((notice) => (
          <li key={`${notice.name}@${notice.version}`}>
            <a href={notice.url} className="kl-name" dir="ltr" rel="noreferrer">{notice.name}</a>
            {notice.version ? <span className="kl-version">{t("version", { version: notice.version })}</span> : null}
            {notice.note ? <p className="kl-note" dir="ltr" lang="en">{notice.note}</p> : null}
          </li>
        ))}
      </ul>
      <details className="kl-entry">
        <summary>
          <span>{cluster.length > 1 ? t("sharedLicenseText", { count: cluster.length }) : t("licenseText")}</span>
          <span className="kl-toggle" aria-hidden="true">+</span>
        </summary>
        <div className="kl-entry-body">
          <pre dir="ltr" lang="en">{texts[licenseText]}</pre>
          {noticeText === null ? null : <><h3>{t("noticeText")}</h3><pre dir="ltr" lang="en">{texts[noticeText]}</pre></>}
        </div>
      </details>
    </>
  );
}
