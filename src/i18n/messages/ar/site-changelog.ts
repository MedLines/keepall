import type { CatalogueOf } from "../en";
import type { siteChangelogMessages as english } from "../en/site-changelog";

/** Arabic text for ../en/site-changelog.ts, key for key. */
export const siteChangelogMessages: CatalogueOf<typeof english> = {
  SiteChangelog: {
    metaTitle: "سجل التغييرات · Keepall",
    metaDescription: "الميزات الجديدة والتحسينات المفيدة والإصلاحات في Keepall، من القراءة دون اتصال وأدوات الصور إلى الاستيراد والنسخ الاحتياطية.",
    title: "سجل التغييرات",
    eyebrow: "تحديثات Keepall",
    description: "ميزات جديدة وتحسينات مفيدة وإصلاحات. إليك ما تغيّر في مكتبتك.",
    monthsLabel: "أشهر سجل التغييرات",
    /** The month links at the top of the page. */
    months: {
      october: "أكتوبر",
      september: "سبتمبر",
      august: "أغسطس",
    },
    /** An entry's date link. The date is already formatted, such as "October 19, 2026". */
    entryLink: "رابط إلى {date}: {title}",
    latest: "آخر تحديث",
    /** Headings of an entry's lists of changes. */
    kinds: {
      new: "جديد",
      improved: "تحسينات",
      fixed: "إصلاحات",
    },
    guidesLabel: "المساعدة بشأن: {title}",
    helpPrompt: "تبحث عن الخطوات؟",
    helpLink: "استكشاف أدلة المساعدة",
  },
};
