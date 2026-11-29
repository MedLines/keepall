import { readdirSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, test } from "vitest";
import { chromeI18n, extensionCatalogue, type ExtensionCatalogue } from "./extension-test-i18n";

const catalogue = extensionCatalogue();
const keys = Object.keys(catalogue);
// Built from src/extension by `pnpm build:extension`; their sources are scanned instead.
const GENERATED = ["drawer-styles.js", "note-preview.js"];
const sources = [
  ...readdirSync("extension").filter((file) => /\.(js|html|json)$/.test(file) && !GENERATED.includes(file)).map((file) => `extension/${file}`),
  ...readdirSync("src/extension").filter((file) => /\.(js|ts|tsx)$/.test(file) && !/\.test\./.test(file)).map((file) => `src/extension/${file}`),
].map((file) => readFileSync(file, "utf8")).join("\n");
const used = (pattern: RegExp) => [...sources.matchAll(pattern)].map((match) => match[1]);
// Keys named directly; `msg(done ? "a" : "b")` counts as using both through `literals`.
const directKeys = new Set([
  ...used(/\bmsg\("([^"]+)"/g),
  ...used(/\bdata-i18n(?:-[a-z-]+)?="([^"]+)"/g),
  ...used(/__MSG_(\w+)__/g),
]);
const pluralBases = new Set(used(/\bmsgCount\("([^"]+)"/g));
const literals = new Set(used(/"(\w+)"/g));

test("every catalogue entry has a valid name and a description for translators", () => {
  for (const key of keys) {
    expect(key, key).toMatch(/^[a-z][a-zA-Z0-9]*(_(zero|one|two|few|many|other))?$/);
    expect(catalogue[key].description?.trim(), key).toBeTruthy();
  }
  const lower = keys.map((key) => key.toLowerCase());
  expect(lower.filter((key, index) => lower.indexOf(key) !== index), "names that differ only by case").toEqual([]);
  expect(() => chromeI18n()).not.toThrow();
});

test("every key the extension uses exists, and every key is used", () => {
  expect([...directKeys].filter((key) => !catalogue[key])).toEqual([]);
  expect([...pluralBases].filter((base) => !catalogue[`${base}_other`])).toEqual([]);
  const unused = keys.filter((key) => !directKeys.has(key) && !literals.has(key) && !pluralBases.has(key.replace(/_(zero|one|two|few|many|other)$/, "")));
  expect(unused).toEqual([]);
});

test("the fake substitutes like Chrome", () => {
  const i18n = chromeI18n({ messages: {
    sample: { message: "$WHO$ owes $$5 ($1, $2, $9) $x", placeholders: { who: { content: "<$1>" } } },
    literal: { message: "Open $URL$.", placeholders: { url: { content: "chrome://extensions" } } },
  } });
  expect(i18n.getMessage("SAMPLE", ["Ana", "two"])).toBe("<Ana> owes $5 (Ana, two, ) ");
  expect(i18n.getMessage("literal")).toBe("Open chrome://extensions.");
  expect(i18n.getMessage("optionsLocalLibraryDestination", "http://localhost:3001")).toBe("Local library · http://localhost:3001");
  expect(i18n.getMessage("missing")).toBe("");
  expect(i18n.getMessage("sample", Array.from({ length: 10 }, String))).toBeUndefined();
  expect(() => chromeI18n({ messages: { broken: { message: "$NOPE$" } } })).toThrow("$NOPE$");
});

// Runs the helper block from README.md, so the documented code is the tested code.
const readme = readFileSync("extension/README.md", "utf8");
const helpers = readme.match(/```js\n((?:\s*)\/\/ Interface text helpers[\s\S]*?)```/)![1];
const items: ExtensionCatalogue = {
  testItems_one: { message: "$1 item in $2", description: "test" },
  testItems_other: { message: "$1 items in $2", description: "test" },
};
function run(options: Parameters<typeof chromeI18n>[0]) {
  return runInNewContext(`${helpers}\n({ msg, msgCount, uiDir })`, { chrome: { i18n: chromeI18n(options) }, Intl }) as {
    msg: (key: string, ...subs: unknown[]) => string;
    msgCount: (base: string, n: number, ...subs: unknown[]) => string;
    uiDir: string;
  };
}

test("README helpers pick plural forms with the catalogue's language", () => {
  const en = run({ messages: items });
  expect(en.msg("optionsHeading")).toBe("Capture settings");
  expect(en.msg("optionsLocalLibraryDestination", "http://localhost:3001")).toBe("Local library · http://localhost:3001");
  expect(en.msg("notAKey")).toBe("notAKey");
  expect(en.msgCount("testItems", 1, "Inbox")).toBe("1 item in Inbox");
  expect(en.msgCount("testItems", 1200, "Inbox")).toBe("1,200 items in Inbox");
  // No Russian catalogue, so Chrome shows English: English rules, not Russian ones (21 is "one" in Russian).
  expect(run({ uiLanguage: "ru", messages: items }).msgCount("testItems", 21, "Inbox")).toBe("21 items in Inbox");
  const fr = run({ uiLanguage: "fr-CA", messages: {
    languageTag: { message: "fr", description: "test" },
    testItems_one: { message: "$1 élément dans $2", description: "test" },
    testItems_other: { message: "$1 éléments dans $2", description: "test" },
  } });
  expect(fr.msgCount("testItems", 0, "Boîte")).toBe("0 élément dans Boîte");
  // French says "many" for a million; with no _many key it falls back to _other.
  expect(fr.msgCount("testItems", 1_000_000, "Boîte")).toBe(`${(1_000_000).toLocaleString("fr-CA")} éléments dans Boîte`);
});

test("README helpers mirror only when Chrome's right-to-left language has a catalogue", () => {
  expect(run({}).uiDir).toBe("ltr");
  expect(run({ uiLanguage: "fr", messages: { languageTag: { message: "fr", description: "test" } } }).uiDir).toBe("ltr");
  // Chrome says rtl for Arabic, but with no Arabic catalogue the text is English and stays left to right.
  expect(run({ uiLanguage: "ar" }).uiDir).toBe("ltr");
  expect(run({ uiLanguage: "ar", messages: { languageTag: { message: "ar", description: "test" } } }).uiDir).toBe("rtl");
  expect(run({ uiLanguage: "he", messages: { languageTag: { message: "he", description: "test" } } }).uiDir).toBe("rtl");
});
