import { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import { createTranslator } from "use-intl/core";
import { siteLanguageOf } from "@/app/website-routes";
import { catalogue, type Namespace } from "./catalogue";
import { formatLocaleFor, type Language } from "./locales";
import { useRoutePathname } from "./route-pathname";
import { getLanguageSnapshot, getServerLanguageSnapshot, readBrowserLanguages, subscribeToLanguage } from "./locale-preference";

export type { Namespace } from "./catalogue";

/** The `t` that useTranslations(namespace) returns, for helpers that format text outside a component. */
export type Translations<N extends Namespace> = ReturnType<typeof useTranslations<N>>;

/** Storybook (and tests) pin a language here instead of reading the URL or the saved preference. */
export const LanguageOverrideContext = createContext<Language | null>(null);

const subscribeNever = () => () => {};

/**
 * The interface language. On a website page it is the page's language, from its URL (/fr/… is French),
 * on the server too. Elsewhere it renders English on the server and during hydration, then the saved one.
 * Under an override it leaves the page alone: the extension drawer renders inside other sites, and
 * subscribing would rewrite the host page's <html lang>.
 */
export function useLanguage(): Language {
  const override = useContext(LanguageOverrideContext);
  const pathname = useRoutePathname();
  const saved = useSyncExternalStore(
    override ? subscribeNever : subscribeToLanguage,
    override ? getServerLanguageSnapshot : getLanguageSnapshot,
    getServerLanguageSnapshot,
  );
  return override ?? (pathname ? siteLanguageOf(pathname) : null) ?? saved;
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
  return useMemo(
    () => createTranslator({ locale: language, messages: catalogue(language), namespace }),
    [language, namespace],
  );
}
