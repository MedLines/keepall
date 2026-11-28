import type catalogue from "../../extension/_locales/en/messages.json";
import { DEFAULT_LANGUAGE, isLanguage, type Language } from "@/i18n/locales";

// The drawer bundle runs as a content script, so chrome.i18n is there; this is the part it uses.
declare const chrome: { i18n: { getMessage(key: string, substitutions?: string[]): string } };

/** A key of extension/_locales/en/messages.json. */
export type ExtensionMessageKey = keyof typeof catalogue;

/** Interface text helpers (extension/README.md, "Interface text"), with keys checked against the English catalogue. */
export const msg = (key: ExtensionMessageKey, ...subs: (string | number)[]) => chrome.i18n.getMessage(key, subs.map(String)) || key;

/**
 * The web app language that matches the extension catalogue Chrome chose, for app components the
 * drawer mounts, so their text follows Chrome's language like the rest of the drawer.
 */
export function drawerLanguage(): Language {
  const tag = msg("languageTag");
  return isLanguage(tag) ? tag : DEFAULT_LANGUAGE;
}
