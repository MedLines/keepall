import { SITE_LANGUAGE_PREFIXES, WEBSITE_ROUTES, siteLanguageOf } from "@/app/website-routes";
import { loadCatalogue, loadedCatalogue, requestCatalogue } from "./catalogue";
import { AVAILABLE_LANGUAGES, BROWSER_MATCHED_LANGUAGES, DEFAULT_LANGUAGE, RTL_LANGUAGES, isLanguage, languageDirection, matchBrowserLanguage, type Language } from "./locales";

export const LANGUAGE_STORAGE_KEY = "keepall-language-v1";
const LANGUAGE_CHANGED_EVENT = "keepall-language-changed";

/** The browser's preferred languages; empty where the browser reports none. */
export function readBrowserLanguages(): string[] {
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
  return languages.filter((tag): tag is string => typeof tag === "string" && tag !== "");
}

function readSavedLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isLanguage(saved)) return saved;
  } catch {
    // Blocked storage falls back to the browser's languages.
  }
  return matchBrowserLanguage(readBrowserLanguages());
}

/** Sets <html lang> and the <html dir> that goes with it. */
function applyDocumentLanguage(language: Language): void {
  document.documentElement.lang = language;
  document.documentElement.dir = languageDirection(language);
}

/**
 * Runs `apply` once the language's catalogue is at hand (right away when it is), so direction and text
 * change in the same frame. A deferred `apply` runs only if `stillWanted` says nothing chose another language
 * meanwhile. When the fetch fails, `apply` never runs: the page keeps its language, and the next call fetches again.
 */
function whenCatalogueLoaded(language: Language, stillWanted: () => boolean, apply: () => void): void {
  if (loadedCatalogue(language)) apply();
  else void requestCatalogue(language).then((ready) => { if (ready && stillWanted()) apply(); });
}

/**
 * <html lang> (and dir) holds the language of the current route: a website page's own language (from its URL),
 * otherwise the saved interface language. The init script sets it before the first paint, and
 * DocumentLanguageSync (./site-language.tsx) after each client-side navigation.
 */
export function documentLanguageFor(pathname: string): Language {
  return siteLanguageOf(pathname) ?? readSavedLanguage();
}

/** Applies documentLanguageFor to <html lang> and dir and, when it changes, tells useLanguage subscribers. */
export function syncDocumentLanguage(pathname: string = location.pathname): void {
  const language = documentLanguageFor(pathname);
  if (document.documentElement.lang === language) return;
  whenCatalogueLoaded(language, () => documentLanguageFor(location.pathname) === language, () => {
    applyDocumentLanguage(language);
    window.dispatchEvent(new Event(LANGUAGE_CHANGED_EVENT));
  });
}

let shownLanguage: Language = DEFAULT_LANGUAGE;

/**
 * The language for components outside a LanguageOverrideContext: the route's <html lang>, once its
 * catalogue is at hand. Until then, the language shown so far, so text never drops back to English.
 */
export function getLanguageSnapshot(): Language {
  const current = document.documentElement.lang;
  const language = isLanguage(current) ? current : DEFAULT_LANGUAGE;
  if (loadedCatalogue(language)) shownLanguage = language;
  return shownLanguage;
}

export function getServerLanguageSnapshot(): Language {
  return DEFAULT_LANGUAGE;
}

export function subscribeToLanguage(onChange: () => void): () => void {
  // Also restores the attributes after a development Strict Mode remount. Only when the language is
  // wrong: every component that subscribes runs this, and a dir set on purpose for the same language stays.
  const language = documentLanguageFor(location.pathname);
  if (document.documentElement.lang !== language) applyDocumentLanguage(language);
  // The page language's catalogue may still be on its way; the snapshot changes when it arrives.
  if (!loadedCatalogue(language)) void loadCatalogue(language).then(onChange);
  function onStorage(event: StorageEvent) {
    if (event.key !== null && event.key !== LANGUAGE_STORAGE_KEY) return;
    const next = documentLanguageFor(location.pathname);
    whenCatalogueLoaded(next, () => documentLanguageFor(location.pathname) === next, () => {
      applyDocumentLanguage(next);
      onChange();
    });
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(LANGUAGE_CHANGED_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(LANGUAGE_CHANGED_EVENT, onChange);
  };
}

let chosenLanguage: Language | undefined;

/**
 * Saves and shows the chosen interface language once its catalogue is at hand. If the fetch fails (offline),
 * nothing changes, the saved language included, so the setting keeps showing the language on screen and a
 * reload or another tab does not switch to a language this page could not show. Choosing it again retries.
 */
export function setLanguagePreference(language: Language): void {
  chosenLanguage = language;
  // A website page keeps its own language; the preference applies to app routes.
  const shown = siteLanguageOf(location.pathname) ?? language;
  whenCatalogueLoaded(shown, () => chosenLanguage === language, () => {
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // The selection still works for this page when browser storage is blocked.
    }
    applyDocumentLanguage(shown);
    window.dispatchEvent(new Event(LANGUAGE_CHANGED_EVENT));
  });
}

// Static, trusted source only. Runs before the first paint. It sets <html lang> and dir only: on a website
// page to the page's language (English, or the language of its /fr-style prefix), elsewhere to the saved
// language; dir follows languageDirection. Text that the server rendered in English switches to the saved language when the page hydrates.
export const LANGUAGE_INIT_SCRIPT = `(()=>{const a=${JSON.stringify(AVAILABLE_LANGUAGES)},m=${JSON.stringify(BROWSER_MATCHED_LANGUAGES)},w=${JSON.stringify(WEBSITE_ROUTES)},x=${JSON.stringify(SITE_LANGUAGE_PREFIXES)},s=p=>w.some(r=>p===r||p.startsWith(r+"/"));let p=location.pathname,l;for(const f of x)if(p===f||p.startsWith(f+"/")){p=p.slice(f.length);l=s(p)?f.slice(1):"-"}if(l==="-")l=void 0;else if(!l&&s(p))l="${DEFAULT_LANGUAGE}";if(!l){try{l=localStorage.getItem("${LANGUAGE_STORAGE_KEY}")}catch{}if(!a.includes(l)){l="${DEFAULT_LANGUAGE}";for(const t of navigator.languages?.length?navigator.languages:[navigator.language]){const b=String(t??"").split("-")[0].toLowerCase();if(m.includes(b)){l=b;break}}}}const e=document.documentElement;e.lang=l;e.dir=${JSON.stringify(RTL_LANGUAGES)}.includes(l.split("-")[0].toLowerCase())?"rtl":"ltr"})()`;
