/**
 * English text shared by the website pages (/about, /help, /blog, /contact, …): the marketing header
 * and footer and the page frame. Server Components read it with getTranslations(lang, "SiteShell")
 * from src/i18n/server.ts. Each page's own text lives in its en/site-*.ts file. See ../en.ts for the
 * conventions and docs/interface-conventions.md for the website pattern.
 */
export const siteShellMessages = {
  SiteShell: {
    skipToContent: "Skip to content",
    homeLabel: "Keepall home",
    mainNavigation: "Main navigation",
    features: "Features",
    extension: "Extension",
    install: "Install",
    help: "Help",
    blog: "Blog",
    contact: "Contact",
    openAppLabel: "Open Keepall",
    openApp: "Open <app>Keepall</app>",
    footerNavigation: "Footer navigation",
    about: "About",
    changelog: "Changelog",
    privacy: "Privacy",
    licenses: "Licenses",
    storageAndBackups: "Storage & backups",
    extensionPrivacy: "Extension privacy",
    chromeExtension: "Chrome extension ↗",
    footerTagline: "Your library stays on your device.",
    /** Alt text of the shared Open Graph and Twitter image (public/opengraph-image.png). */
    shareImageAlt: "Keepall, a personal library for links, notes, images, videos, and documents, with a view of the app",
  },
} as const;
