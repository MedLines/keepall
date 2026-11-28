import { expect, test } from "vitest";
import { extensionPrivacyMetadata } from "./extension-privacy/extension-privacy-page";
import { guideMetadata } from "./help/guide-page";
import { helpIndexMetadata } from "./help/help-index-page";
import { websitePageMetadata } from "./website-metadata";

test("share cards follow the page language", () => {
  const { openGraph, twitter } = websitePageMetadata("fr", "/help/notes", { title: "Notes", description: "Écrire des notes" });
  expect(openGraph).toMatchObject({
    url: "/fr/help/notes",
    locale: "fr_FR",
    alternateLocale: ["en_US"],
    images: [{ alt: expect.stringContaining("bibliothèque personnelle") }],
  });
  expect(twitter.images[0].alt).toBe(openGraph.images[0].alt);
  expect(websitePageMetadata("en", "/help/notes", { title: "Notes", description: "Write notes" }).openGraph).toMatchObject({
    url: "/help/notes",
    locale: "en_US",
    alternateLocale: ["fr_FR"],
  });
});

test.each([
  ["help index", helpIndexMetadata("fr")],
  ["guide", guideMetadata("fr", "getting-started")],
  ["extension privacy", extensionPrivacyMetadata("fr")],
])("the French %s page shares its own title and description", (_, metadata) => {
  expect(metadata.openGraph).toMatchObject({ title: metadata.title, description: metadata.description, locale: "fr_FR" });
  expect(metadata.twitter).toMatchObject({ title: metadata.title, description: metadata.description });
});
