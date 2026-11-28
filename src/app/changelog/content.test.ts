import { expect, test } from "vitest";
import { changelogEntriesFor } from "./content";

/** What a translation must keep from English: ids, dates, kinds of change, note counts, and guide paths. */
const shape = (lang: "en" | "fr") => changelogEntriesFor(lang).map((entry) => ({
  id: entry.id,
  date: entry.date,
  sections: entry.sections.map((section) => [section.label, section.notes.length]),
  guides: entry.guides?.map((guide) => guide.href),
}));

test("the French changelog has every English entry, note, and guide link", () => {
  expect(shape("fr")).toEqual(shape("en"));
});

test("the French changelog is translated", () => {
  const english = changelogEntriesFor("en");
  changelogEntriesFor("fr").forEach((entry, index) => {
    expect(entry.title).not.toBe(english[index].title);
    expect(entry.summary).not.toBe(english[index].summary);
  });
});
