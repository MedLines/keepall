import type { CatalogueOf } from "../en";
import type { siteChangelogMessages as english } from "../en/site-changelog";

/** Spanish text for ../en/site-changelog.ts, key for key. Starts as an English copy for translators to replace. */
export const siteChangelogMessages: CatalogueOf<typeof english> = {
  SiteChangelog: {
    metaTitle: "Changelog · Keepall",
    metaDescription: "New features, useful improvements, and fixes to Keepall, from offline reading and image tools to imports and backups.",
    title: "Changelog",
    eyebrow: "Keepall updates",
    description: "New features, useful improvements, and fixes. Here's what's changed in your library.",
    monthsLabel: "Changelog months",
    /** The month links at the top of the page. */
    months: {
      october: "October",
      september: "September",
      august: "August",
    },
    /** An entry's date link. The date is already formatted, such as "October 19, 2026". */
    entryLink: "Link to {date}: {title}",
    latest: "Latest update",
    /** Headings of an entry's lists of changes. */
    kinds: {
      new: "New",
      improved: "Improved",
      fixed: "Fixed",
    },
    guidesLabel: "Help for {title}",
    helpPrompt: "Looking for the steps?",
    helpLink: "Explore the Help guides",
  },
};
