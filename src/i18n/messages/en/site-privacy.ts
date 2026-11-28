/**
 * English text for the website's privacy pages, /privacy and /extension-privacy: headings, labels, and
 * metadata. The policies themselves are long-form prose in per-language modules (privacy/policy.tsx,
 * extension-privacy/policy.tsx and their .fr twins). See ./site-shell.ts for the website pattern.
 */
export const sitePrivacyMessages = {
  SitePrivacy: {
    metaTitle: "Privacy · Keepall",
    metaDescription: "How Keepall stores your local library, uses network services, and handles backups and browser storage.",
    title: "Privacy",
    eyebrow: "Your data",
    description: "Your library lives in your browser. Here is what stays on this device, what uses the internet, and how to keep a recovery copy.",
  },
  SiteExtensionPrivacy: {
    metaTitle: "Keepall Capture privacy · Keepall",
    metaDescription: "How the Keepall Capture Chrome extension handles saved links, notes, images, and local files.",
    homeLabel: "Keepall home",
    backToLibrary: "Back to library",
    eyebrow: "Keepall Capture",
    title: "Privacy",
    lastUpdated: "Last updated November 21, 2026",
    intro: "This page covers the Chrome extension. Read <privacy>Keepall's app-wide privacy page</privacy> for browser storage, network requests, and backups.",
  },
} as const;
