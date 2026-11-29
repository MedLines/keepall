import type { CatalogueOf } from "../en";
import type { siteShellMessages as english } from "../en/site-shell";

/** Spanish text for ../en/site-shell.ts, key for key. Starts as an English copy for translators to replace. */
export const siteShellMessages: CatalogueOf<typeof english> = {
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
    storageAndBackups: "Storage & backups",
    extensionPrivacy: "Extension privacy",
    chromeExtension: "Chrome extension ↗",
    footerTagline: "Your library stays on your device.",
    /** Alt text of the shared Open Graph and Twitter image (public/opengraph-image.png). */
    shareImageAlt: "Keepall, a personal library for links, notes, images, videos, and documents, with a view of the app",
  },
};
