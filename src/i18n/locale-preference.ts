import { SITE_LANGUAGE_PREFIXES, WEBSITE_ROUTES, siteLanguageOf } from "@/app/website-routes";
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
  applyDocumentLanguage(language);
  window.dispatchEvent(new Event(LANGUAGE_CHANGED_EVENT));
}

/** The language for components outside a LanguageOverrideContext: the route's <html lang>. */
export function getLanguageSnapshot(): Language {
  const current = document.documentElement.lang;
  return isLanguage(current) ? current : DEFAULT_LANGUAGE;
}

export function getServerLanguageSnapshot(): Language {
  return DEFAULT_LANGUAGE;
}

export function subscribeToLanguage(onChange: () => void): () => void {
  // Also restores the attributes after a development Strict Mode remount. Only when the language is
  // wrong: every component that subscribes runs this, and a dir set on purpose for the same language stays.
  const language = documentLanguageFor(location.pathname);
  if (document.documentElement.lang !== language) applyDocumentLanguage(language);
  function onStorage(event: StorageEvent) {
    if (event.key !== null && event.key !== LANGUAGE_STORAGE_KEY) return;
    applyDocumentLanguage(documentLanguageFor(location.pathname));
    onChange();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(LANGUAGE_CHANGED_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(LANGUAGE_CHANGED_EVENT, onChange);
  };
}

export function setLanguagePreference(language: Language): void {
  // A website page keeps its own language; the preference applies to app routes.
  applyDocumentLanguage(siteLanguageOf(location.pathname) ?? language);
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // The selection still works for this page when browser storage is blocked.
  }
  window.dispatchEvent(new Event(LANGUAGE_CHANGED_EVENT));
}

// Static, trusted source only. Runs before the first paint. It sets <html lang> and dir only: on a website
// page to the page's language (English, or the language of its /fr-style prefix), elsewhere to the saved
// language; dir follows languageDirection. Text that the server rendered in English switches to the saved language when the page hydrates.
export const LANGUAGE_INIT_SCRIPT = `(()=>{const a=${JSON.stringify(AVAILABLE_LANGUAGES)},m=${JSON.stringify(BROWSER_MATCHED_LANGUAGES)},w=${JSON.stringify(WEBSITE_ROUTES)},x=${JSON.stringify(SITE_LANGUAGE_PREFIXES)},s=p=>w.some(r=>p===r||p.startsWith(r+"/"));let p=location.pathname,l;for(const f of x)if(p===f||p.startsWith(f+"/")){p=p.slice(f.length);l=s(p)?f.slice(1):"-"}if(l==="-")l=void 0;else if(!l&&s(p))l="${DEFAULT_LANGUAGE}";if(!l){try{l=localStorage.getItem("${LANGUAGE_STORAGE_KEY}")}catch{}if(!a.includes(l)){l="${DEFAULT_LANGUAGE}";for(const t of navigator.languages?.length?navigator.languages:[navigator.language]){const b=String(t??"").split("-")[0].toLowerCase();if(m.includes(b)){l=b;break}}}}const e=document.documentElement;e.lang=l;e.dir=${JSON.stringify(RTL_LANGUAGES)}.includes(l.split("-")[0].toLowerCase())?"rtl":"ltr"})()`;
