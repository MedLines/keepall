import { readFileSync } from "node:fs";

// A stand-in for chrome.i18n in tests that run extension scripts in node:vm.
// Add `i18n: chromeI18n()` to the fake `chrome` object and the script reads the real
// extension/_locales/en/messages.json, so assertions stay in English.
// It follows Chrome's extensions/common/message_bundle.cc and i18n_hooks_delegate.cc.

export type ExtensionCatalogue = Record<string, {
  message: string;
  description?: string;
  placeholders?: Record<string, { content: string; example?: string }>;
}>;

export function extensionCatalogue(locale = "en"): ExtensionCatalogue {
  return JSON.parse(readFileSync(`extension/_locales/${locale}/messages.json`, "utf8"));
}

const VALID_NAME = /^[a-zA-Z0-9_@]+$/;
const RTL_LANGUAGES = ["ar", "fa", "he", "ur"];

// Chrome swaps $name$ for its placeholder's content when it loads the bundle, and refuses
// to load the extension when a placeholder is undefined.
function replacePlaceholders(key: string, entry: ExtensionCatalogue[string]) {
  const placeholders = new Map(Object.entries(entry.placeholders ?? {}).map(([name, value]) => [name.toLowerCase(), value.content]));
  let message = entry.message;
  let begin = 0;
  for (;;) {
    begin = message.indexOf("$", begin);
    if (begin === -1) return message;
    begin += 1;
    if (begin >= message.length) return message;
    const end = message.indexOf("$", begin);
    if (end === -1) return message;
    const name = message.slice(begin, end);
    if (!VALID_NAME.test(name)) continue;
    const content = placeholders.get(name.toLowerCase());
    if (content === undefined) throw new Error(`${key}: variable $${name}$ used but not defined.`);
    message = message.slice(0, begin - 1) + content + message.slice(end + 1);
  }
}

// base::ReplaceStringPlaceholders: $1–$9 take substitutions (missing ones become ""),
// a run of n+1 dollars prints n, and any other $x drops both characters.
function substitute(message: string, substitutions: string[]) {
  let result = "";
  for (let index = 0; index < message.length; index++) {
    if (message[index] !== "$") { result += message[index]; continue; }
    if (index + 1 === message.length) break;
    index++;
    if (message[index] === "$") {
      while (message[index] === "$") { result += "$"; index++; }
      index--;
    } else if (message[index] >= "1" && message[index] <= "9") {
      result += substitutions[Number(message[index]) - 1] ?? "";
    }
  }
  return result;
}

/**
 * A fake `chrome.i18n`. `messages` is layered over English the way Chrome falls back to
 * default_locale key by key, so a test can stand in a translation or extra keys.
 */
export function chromeI18n({ uiLanguage = "en", messages = {} }: { uiLanguage?: string; messages?: ExtensionCatalogue } = {}) {
  const bundle = new Map<string, string>();
  for (const [key, entry] of Object.entries({ ...extensionCatalogue(), ...messages })) {
    if (!VALID_NAME.test(key) || key.startsWith("@@")) throw new Error(`Invalid message name: ${key}`);
    bundle.set(key.toLowerCase(), replacePlaceholders(key, entry));
  }
  const rtl = RTL_LANGUAGES.includes(uiLanguage.split("-")[0]);
  bundle.set("@@extension_id", "test");
  bundle.set("@@ui_locale", uiLanguage.replace("-", "_"));
  bundle.set("@@bidi_dir", rtl ? "rtl" : "ltr");
  bundle.set("@@bidi_reversed_dir", rtl ? "ltr" : "rtl");
  bundle.set("@@bidi_start_edge", rtl ? "right" : "left");
  bundle.set("@@bidi_end_edge", rtl ? "left" : "right");
  return {
    getMessage(name: string, substitutions?: unknown): string | undefined {
      const list = substitutions === undefined ? [] : Array.isArray(substitutions) ? substitutions.map(String) : [String(substitutions)];
      if (typeof name !== "string" || list.length > 9) return undefined;
      const message = bundle.get(name.toLowerCase());
      return message === undefined ? "" : substitute(message, list);
    },
    getUILanguage: () => uiLanguage,
  };
}
