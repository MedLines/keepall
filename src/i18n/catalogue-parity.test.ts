import { parse, TYPE, type MessageFormatElement } from "@formatjs/icu-messageformat-parser";
import { describe, expect, it } from "vitest";
import { en } from "./messages/en";
import { fr } from "./messages/fr";

type Tree = { readonly [key: string]: string | Tree };

function leaves(tree: Tree, prefix = ""): [string, string][] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string" ? [[prefix + key, value] as [string, string]] : leaves(value, `${prefix}${key}.`));
}

/**
 * What a translation must keep from the English message: its arguments, their kinds, select cases and rich tags.
 * Plural cases are the language's own (French "one" also covers 0, so a branch naming one specific item uses "=1"),
 * so `#` and `=N` cases aren't compared.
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
const english = new Map(leaves(en));
const french = leaves(fr);

describe("French catalogue", () => {
  it("has every English key and no others", () => {
    expect(french.map(([key]) => key).sort()).toEqual([...english.keys()].sort());
  });

  it.each(french)("%s keeps the English arguments, select cases and tags", (key, message) => {
    const source = english.get(key)!;
    expect([...signature(parseMessage(message))].sort()).toEqual([...signature(parseMessage(source))].sort());
  });
});
