import type { NamespaceKeys, NestedKeyOf } from "use-intl/core";
import { PSEUDO_LANGUAGE, RTL_PSEUDO_LANGUAGE, isLanguage, type Language } from "./locales";
import { en } from "./messages/en";
// Imported by alias: browser builds of the app swap this module (next.config.ts).
import { bundledCatalogues, importCatalogue, type TranslatedLanguage } from "@/i18n/catalogue-loader";
import { pseudoCatalogue, pseudoRtlMessage } from "./pseudo";

/** A top-level or nested group of the catalogue, such as "ThemeControl" or "SiteShell". */
export type Namespace = NamespaceKeys<typeof en, NestedKeyOf<typeof en>>;

// Every catalogue matches English key for key (Messages); the casts keep English's literal types for checking.
const loaded = new Map<Language, typeof en>([["en", en]]);
for (const [language, messages] of Object.entries(bundledCatalogues)) loaded.set(language as Language, messages as typeof en);
// Fetches in flight. A failed one is dropped, so the next request for that language tries again.
const fetching = new Map<Language, Promise<typeof en | undefined>>();
/** A promise that says when it has settled, in the fields React's use() reads: with a value there, use() returns it without waiting. */
type RenderPromise = Promise<typeof en> & { status?: "pending" | "fulfilled"; value?: typeof en };
// loadCatalogue's promises, kept for good: React's use() needs the same promise on every render.
const rendering = new Map<Language, RenderPromise>();

/**
 * The message catalogue for a language, when it is at hand: always on the server and for English and the
 * pseudo-locales; in the browser once loadCatalogue has fetched it. No React here, so Server Components
 * can use it (see ./server.ts).
 */
export function loadedCatalogue(language: Language): typeof en | undefined {
  if (!loaded.has(language)) {
    if (language === PSEUDO_LANGUAGE) loaded.set(language, pseudoCatalogue(en));
    if (language === RTL_PSEUDO_LANGUAGE) loaded.set(language, pseudoCatalogue(en, pseudoRtlMessage));
  }
  return loaded.get(language);
}

/** The message catalogue for a language that is at hand, otherwise English. */
export function catalogue(language: Language): typeof en {
  return loadedCatalogue(language) ?? en;
}

function fetchCatalogue(language: Language): Promise<typeof en | undefined> {
  const ready = loadedCatalogue(language);
  if (ready) return Promise.resolve(ready);
  let pending = fetching.get(language);
  if (!pending) {
    const request = () => importCatalogue(language as TranslatedLanguage);
    // Ask twice before giving up. A browser can drop the first request, as Chrome sometimes does on the first page
    // after the service worker takes over, and a French page would then turn English over the server's French text.
    pending = request().catch(request).then(
      (messages) => {
        loaded.set(language, messages as typeof en);
        return messages as typeof en;
      },
      () => {
        fetching.delete(language);
        return undefined;
      },
    );
    fetching.set(language, pending);
  }
  return pending;
}

/**
 * Fetches a language's catalogue for a switch of language: resolves true once it is at hand, false when the
 * fetch failed. A call after a failure fetches again.
 */
export function requestCatalogue(language: Language): Promise<boolean> {
  return fetchCatalogue(language).then((messages) => messages !== undefined);
}

function settled(messages: typeof en): RenderPromise {
  return Object.assign(Promise.resolve(messages), { status: "fulfilled" as const, value: messages });
}

/**
 * A language's catalogue for rendering, always as the same promise, so React's use() can wait on it. For a
 * catalogue at hand, use() returns it at once. It never rejects: when the fetch fails it resolves with English,
 * and the page stays in English until a later fetch works.
 */
export function loadCatalogue(language: Language): Promise<typeof en> {
  const ready = loadedCatalogue(language);
  let pending = rendering.get(language);
  if (ready && (!pending || (pending.status === "fulfilled" && pending.value !== ready))) {
    pending = settled(ready);
    rendering.set(language, pending);
  } else if (!pending) {
    const started: RenderPromise = fetchCatalogue(language).then((messages) => messages ?? en);
    started.status = "pending";
    void started.then((messages) => Object.assign(started, { status: "fulfilled", value: messages }));
    pending = started;
    rendering.set(language, pending);
  }
  return pending;
}

// The language init script has already set <html lang> to the language this page will show, so its
// catalogue starts loading alongside the rest of the page's JavaScript, before hydration.
if (typeof document !== "undefined" && isLanguage(document.documentElement.lang)) void loadCatalogue(document.documentElement.lang);
