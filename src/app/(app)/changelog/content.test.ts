import { expect, test } from "vitest";
import type { SiteLanguage } from "../../website-routes";
import { changelogEntriesFor } from "./content";

/** What a translation must keep from English: ids, dates, kinds of change, note counts, and guide paths. */
const shape = (lang: SiteLanguage) => changelogEntriesFor(lang).map((entry) => ({
  id: entry.id,
  date: entry.date,
  sections: entry.sections.map((section) => [section.label, section.notes.length]),
  guides: entry.guides?.map((guide) => guide.href),
}));

test.each(["fr", "ar", "es"] as const)("the %s changelog has every English entry, note, and guide link", (lang) => {
  expect(shape(lang)).toEqual(shape("en"));
});

test("the French changelog is translated", () => {
  const english = changelogEntriesFor("en");
  changelogEntriesFor("fr").forEach((entry, index) => {
    expect(entry.title).not.toBe(english[index].title);
    expect(entry.summary).not.toBe(english[index].summary);
  });
});
