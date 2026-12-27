import { createContext, use, useContext, useMemo, useSyncExternalStore } from "react";
import { createTranslator } from "use-intl/core";
import { loadCatalogue, type Namespace } from "./catalogue";
import { formatLocaleFor, type Language } from "./locales";
import { getLanguageSnapshot, getServerLanguageSnapshot, readBrowserLanguages, subscribeToLanguage } from "./locale-preference";

export type { Namespace } from "./catalogue";

/** The `t` that useTranslations(namespace) returns, for helpers that format text outside a component. */
export type Translations<N extends Namespace> = ReturnType<typeof useTranslations<N>>;

/** Storybook (and tests) pin a language here instead of reading the URL or the saved preference. */
export const LanguageOverrideContext = createContext<Language | null>(null);

/**
 * The language the page's URL asks for (/fr/… is French), or null in the app. RouteLanguageProvider works it out once,
 * in the root layout: reading the route here would redraw every translated component whenever the address changes.
 */
export const RouteLanguageContext = createContext<Language | null>(null);

const subscribeNever = () => () => {};

/**
 * The interface language. On a website page it is the page's language, from its URL (/fr/… is French),
 * on the server too. Elsewhere it renders English on the server and during hydration, then the saved one.
 * Under an override it leaves the page alone: the extension drawer renders inside other sites, and
 * subscribing would rewrite the host page's <html lang>.
 */
export function useLanguage(): Language {
  const override = useContext(LanguageOverrideContext);
  const routeLanguage = useContext(RouteLanguageContext);
  const saved = useSyncExternalStore(
    override ? subscribeNever : subscribeToLanguage,
    override ? getServerLanguageSnapshot : getLanguageSnapshot,
    getServerLanguageSnapshot,
  );
  return override ?? routeLanguage ?? saved;
}

const noBrowserLanguages = () => null;
const browserLanguages = () => readBrowserLanguages().join(",");

/**
 * The locale for Intl date and number formatting. Undefined on the server and during hydration,
 * which is the runtime default, as before.
 */
export function useFormatLocale(): string | undefined {
  const language = useLanguage();
  const languages = useSyncExternalStore(subscribeNever, browserLanguages, noBrowserLanguages);
  return languages === null ? undefined : formatLocaleFor(language, languages ? languages.split(",") : []);
}

/**
 * Interface text for one component, from src/i18n/messages. Keys and ICU arguments are typed
 * against the English catalogue, so `t("missing")` or a missing `{count}` fails typecheck.
 *
 * @example const t = useTranslations("ThemeControl"); t("switchToDark")
 */
export function useTranslations<N extends Namespace>(namespace: N) {
  const language = useLanguage();
  // The saved language only reaches components once its catalogue is loaded (getLanguageSnapshot). A website
  // page's language, from its URL, may still be loading: hydration then waits with the server's HTML on
  // screen, and a client-side navigation waits on the current page.
  // Call use() on every render, never only while the catalogue is missing: when the catalogue arrives just after
  // a component starts to wait, React resumes the component and counts on the same use() call to run the hooks after it.
  const messages = use(loadCatalogue(language));
  return useMemo(
    () => createTranslator({ locale: language, messages, namespace }),
    [language, messages, namespace],
  );
}
