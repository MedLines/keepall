import { parse, TYPE, type MessageFormatElement } from "@formatjs/icu-messageformat-parser";
import { describe, expect, it } from "vitest";
import { ar } from "./messages/ar";
import { en } from "./messages/en";
import { es } from "./messages/es";
import { fr } from "./messages/fr";
import { siteDesignMessages as arDesign } from "./messages/ar/site-design";
import { siteDesignMessages as enDesign } from "./messages/en/site-design";
import { siteDesignMessages as esDesign } from "./messages/es/site-design";
import { siteDesignMessages as frDesign } from "./messages/fr/site-design";

type Tree = { readonly [key: string]: string | Tree };

function leaves(tree: Tree, prefix = ""): [string, string][] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string" ? [[prefix + key, value] as [string, string]] : leaves(value, `${prefix}${key}.`));
}

/**
 * What a translation must keep from the English message: its arguments, their kinds, select cases and rich tags.
 * Plural cases are the language's own (French "one" also covers 0, so a branch naming one specific item uses "=1";
 * Arabic adds zero, two, few and many), so `#` and plural case names aren't compared. Every plural keeps `other`,
 * which the parser requires.
 */
function signature(elements: MessageFormatElement[], out = new Set<string>()): Set<string> {
  for (const element of elements) {
    switch (element.type) {
      case TYPE.argument: out.add(`{${element.value}}`); break;
      case TYPE.number: out.add(`{${element.value}, number${element.style ? `, ${typeof element.style === "string" ? element.style : "::" + element.style.parsedOptions}` : ""}}`); break;
      case TYPE.date: case TYPE.time: out.add(`{${element.value}, ${element.type === TYPE.date ? "date" : "time"}}`); break;
      case TYPE.plural:
        out.add(`{${element.value}, ${element.pluralType === "ordinal" ? "selectordinal" : "plural"}}`);
        for (const option of Object.values(element.options)) signature(option.value, out);
        break;
      case TYPE.select:
        out.add(`{${element.value}, select, ${Object.keys(element.options).sort().join(" ")}}`);
        for (const option of Object.values(element.options)) signature(option.value, out);
        break;
      case TYPE.tag: out.add(`<${element.value}>`); signature(element.children, out); break;
      default: break;
    }
  }
  return out;
}

const parseMessage = (message: string) => parse(message, { ignoreTag: false, requiresOtherClause: true });
// The design site's catalogue (src/i18n/design.ts) is checked with the app's, though it ships on its own.
const english = new Map(leaves({ ...en, ...enDesign }));
const translations = { French: { ...fr, ...frDesign }, Arabic: { ...ar, ...arDesign }, Spanish: { ...es, ...esDesign } } satisfies Record<string, Tree>;

const signatureText = (message: string) => [...signature(parseMessage(message))].sort().join(" ") || "(none)";

/** Every key whose message differs from the English one, so a failure names them all at once. */
function signatureMismatches(messages: [string, string][]): string[] {
  const mismatches: string[] = [];
  for (const [key, message] of messages) {
    const source = english.get(key);
    if (source === undefined) continue;
    let got: string;
    let expected: string;
    try { got = signatureText(message); } catch (error) { mismatches.push(`${key}: does not parse (${String(error)})`); continue; }
    try { expected = signatureText(source); } catch (error) { mismatches.push(`${key}: English does not parse (${String(error)})`); continue; }
    if (got !== expected) mismatches.push(`${key}: got ${got} / expected ${expected}`);
  }
  return mismatches;
}

describe.each(Object.entries(translations))("%s catalogue", (_, catalogue) => {
  const messages = leaves(catalogue);

  it("has every English key and no others", () => {
    expect(messages.map(([key]) => key).sort()).toEqual([...english.keys()].sort());
  });

  it("keeps the English arguments, select cases and tags in every message", () => {
    expect(signatureMismatches(messages)).toEqual([]);
  });
});

describe("signature", () => {
  const signatureOf = (message: string) => [...signature(parseMessage(message))].sort();

  it("lets a language add plural categories", () => {
    expect(signatureOf("{count, plural, zero {لا عناصر} one {عنصر واحد} two {عنصران} few {# عناصر} many {# عنصرًا} other {# عنصر}}"))
      .toEqual(signatureOf("{count, plural, one {# item} other {# items}}"));
  });

  it("still requires the other case and the same arguments", () => {
    expect(() => parseMessage("{count, plural, one {عنصر واحد} two {عنصران}}")).toThrow();
    expect(signatureOf("{count, plural, one {# عنصر} other {# عنصر في {name}}}"))
      .not.toEqual(signatureOf("{count, plural, one {# item} other {# items}}"));
  });
});
