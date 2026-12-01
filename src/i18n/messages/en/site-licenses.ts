/**
 * English text for the website's /licenses page: headings, labels, and metadata. The licence texts
 * themselves are generated from the installed packages (scripts/prepare-licenses.mjs) and stay in
 * their original language. See ./site-shell.ts for the website pattern.
 */
export const siteLicensesMessages = {
  SiteLicenses: {
    metaTitle: "Open-source licenses · Keepall",
    metaDescription: "The open-source packages, fonts, and files Keepall ships, with each one's license and notice texts.",
    eyebrow: "Credits",
    title: "Open-source licenses",
    description: "Keepall is built on open-source software. Here is every package, font, and file this site ships, with its license.",
    ownLicense: "Keepall's own code is under the <license>MIT License</license>. The Chrome extension carries the notices for the code it bundles in its THIRD_PARTY_NOTICES.txt file.",
    summary: "This build includes {packages, plural, one {# package} other {# packages}} and {files, plural, one {# component} other {# components}} copied or compiled into them, under {licenses, plural, one {# license} other {# licenses}}. Each name links to its project.",
    licensesNav: "Licenses in this build",
    groupCount: "{count, plural, one {# item} other {# items}}",
    version: "Version {version}",
    licenseText: "License text",
    sharedLicenseText: "License text shared by these {count, plural, one {# item} other {# items}}",
    noticeText: "NOTICE file",
  },
} as const;
