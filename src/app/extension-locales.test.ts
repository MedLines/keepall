import { readdirSync } from "node:fs";
import { expect, test } from "vitest";
import { extensionCatalogue, type ExtensionCatalogue } from "./extension-test-i18n";

const PLURAL = /_(zero|one|two|few|many|other)$/;
const english = extensionCatalogue();

/** What keeps a translated catalogue from matching English (extension/README.md, "Adding a language"). */
function localeProblems(en: ExtensionCatalogue, translated: ExtensionCatalogue): string[] {
  const problems: string[] = [];
  const names = Object.keys(translated);
  const lower = names.map((key) => key.toLowerCase());
  for (const key of names.filter((key, index) => lower.indexOf(key.toLowerCase()) !== index)) problems.push(`${key}: differs from another key only by case`);
  const enByLower = new Map(Object.keys(en).map((key) => [key.toLowerCase(), key]));
  for (const key of Object.keys(en)) if (!lower.includes(key.toLowerCase())) problems.push(`${key}: missing`);
  for (const key of names) {
    const enKey = enByLower.get(key.toLowerCase());
    // A language may add plural forms English lacks (README, "Plurals"); they follow the base's `_other`.
    const reference = enKey ?? (PLURAL.test(key) ? enByLower.get(key.replace(PLURAL, "_other").toLowerCase()) : undefined);
    if (!reference) { problems.push(`${key}: not in English`); continue; }
    if (enKey && enKey !== key) problems.push(`${key}: spelled ${enKey} in English`);
    const entry = translated[key];
    if (typeof entry?.message !== "string" || !entry.message.trim()) problems.push(`${key}: empty message`);
    const placeholders = (catalogueEntry: ExtensionCatalogue[string]) => Object.entries(catalogueEntry?.placeholders ?? {})
      .map(([name, { content }]) => `${name.toLowerCase()}=${content}`).sort();
    if (placeholders(entry).join() !== placeholders(en[reference]).join()) problems.push(`${key}: placeholders differ from English`);
    const defined = new Set(Object.keys(entry?.placeholders ?? {}).map((name) => name.toLowerCase()));
    for (const [, name] of (entry?.message ?? "").replaceAll("$$", "").matchAll(/\$([a-zA-Z0-9_@]+)\$/g)) {
      if (!defined.has(name.toLowerCase())) problems.push(`${key}: $${name}$ is not a placeholder`);
    }
  }
  return problems;
}

const locales = readdirSync("extension/_locales").filter((locale) => locale !== "en");

test("every other locale has exactly English's keys, placeholders and non-empty messages", () => {
  for (const locale of locales) expect(localeProblems(english, extensionCatalogue(locale)), locale).toEqual([]);
});

test("the check finds missing, extra, empty and mismatched entries", () => {
  const en: ExtensionCatalogue = {
    languageTag: { message: "en" },
    hello: { message: "Hello $NAME$", placeholders: { name: { content: "$1" } } },
    itemCount_one: { message: "$COUNT$ item", placeholders: { count: { content: "$1" } } },
    itemCount_other: { message: "$COUNT$ items", placeholders: { count: { content: "$1" } } },
  };
  expect(localeProblems(en, structuredClone(en))).toEqual([]);
  const withMany = { ...structuredClone(en), itemCount_many: { message: "$COUNT$ d’éléments", placeholders: { count: { content: "$1" } } } };
  expect(localeProblems(en, withMany)).toEqual([]);
  expect(localeProblems(en, {
    LanguageTag: { message: " " },
    hello: { message: "Bonjour $NOM$", placeholders: { name: { content: "$1" } } },
    itemCount_other: { message: "$COUNT$ éléments", placeholders: { count: { content: "$2" } } },
    itemcount_other: { message: "$COUNT$ éléments", placeholders: { count: { content: "$1" } } },
    extra: { message: "Extra" },
  })).toEqual([
    "itemcount_other: differs from another key only by case",
    "itemCount_one: missing",
    "LanguageTag: spelled languageTag in English",
    "LanguageTag: empty message",
    "hello: $NOM$ is not a placeholder",
    "itemCount_other: placeholders differ from English",
    "itemcount_other: spelled itemCount_other in English",
    "extra: not in English",
  ]);
});
