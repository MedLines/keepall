import { expect, test } from "vitest";
import { extensionPrivacyMetadata } from "./(app)/extension-privacy/extension-privacy-page";
import { guideMetadata } from "./(app)/help/guide-page";
import { helpIndexMetadata } from "./(app)/help/help-index-page";
import { websitePageMetadata } from "./website-metadata";

test("share cards follow the page language", () => {
  const { openGraph, twitter } = websitePageMetadata("fr", "/help/notes", { title: "Notes", description: "Écrire des notes" });
  expect(openGraph).toMatchObject({
    url: "/fr/help/notes",
    locale: "fr_FR",
    alternateLocale: ["en_US", "ar_AR", "es_ES"],
    images: [{ alt: expect.stringContaining("bibliothèque personnelle") }],
  });
  expect(twitter.images[0].alt).toBe(openGraph.images[0].alt);
  expect(websitePageMetadata("en", "/help/notes", { title: "Notes", description: "Write notes" }).openGraph).toMatchObject({
    url: "/help/notes",
    locale: "en_US",
    alternateLocale: ["fr_FR", "ar_AR", "es_ES"],
  });
  expect(websitePageMetadata("ar", "/help/notes", { title: "Notes", description: "Write notes" })).toMatchObject({
    alternates: { canonical: "/ar/help/notes", languages: { en: "/help/notes", fr: "/fr/help/notes", ar: "/ar/help/notes", es: "/es/help/notes", "x-default": "/help/notes" } },
    openGraph: { url: "/ar/help/notes", locale: "ar_AR", alternateLocale: ["en_US", "fr_FR", "es_ES"] },
  });
  expect(websitePageMetadata("es", "/help/notes", { title: "Notes", description: "Write notes" })).toMatchObject({
    alternates: { canonical: "/es/help/notes", languages: { en: "/help/notes", fr: "/fr/help/notes", ar: "/ar/help/notes", es: "/es/help/notes", "x-default": "/help/notes" } },
    openGraph: { url: "/es/help/notes", locale: "es_ES", alternateLocale: ["en_US", "fr_FR", "ar_AR"] },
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
