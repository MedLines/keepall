import { useDirection } from "@/components/ui/primitives/direction-provider";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { createTranslator } from "use-intl/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageSetting } from "@/app/language-setting";
import { useSitePath } from "@/app/use-site-path";
import { ThemeControl } from "@/app/theme-control";
import { formatLocaleFor, languageDirection, matchBrowserLanguage, UNREVIEWED_LANGUAGES } from "./locales";
import { LANGUAGE_INIT_SCRIPT, LANGUAGE_STORAGE_KEY, setLanguagePreference, syncDocumentLanguage } from "./locale-preference";
import { en } from "./messages/en";
import { fr } from "./messages/fr";
import { getTranslations } from "./server";
import { pseudoCatalogue, pseudoMessage, pseudoRtlMessage } from "./pseudo";
import { LanguageDirectionProvider, RouteLanguageProvider } from "./site-language";
import { IsolatedText, USER_TEXT } from "./isolated-text";
import { LanguageOverrideContext, useFormatLocale, useTranslations } from "./use-translations";
import { Button } from "@/components/ui/primitives/button";

const navigation = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...await importOriginal<typeof import("next/navigation")>(),
  usePathname: () => navigation.pathname,
}));

function stubBrowserLanguages(languages: string[]) {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(languages);
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.lang = "en";
  document.documentElement.dir = "ltr";
});

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
  navigation.pathname = "/";
});

/** Puts the test on a route, for the init script (location) and for components (usePathname, through RouteLanguageProvider). */
function visit(pathname: string) {
  window.history.replaceState(null, "", pathname);
  navigation.pathname = pathname;
}

describe("pseudo-locale", () => {
  it("stretches text but keeps arguments, plural keys, # and tags", () => {
    expect(pseudoMessage("Save {name}")).toBe("⟦Šááṽé {name}⟧");
    const plural = pseudoMessage("{count, plural, one {# item} other {# items}} in <b>Inbox</b>");
    expect(plural).toMatch(/^⟦\{count, plural, one \{# [^{}]+\} other \{# [^{}]+\}\} [^<]+ <b>[^<]+<\/b>⟧$/);
    expect(plural).not.toMatch(/item|Inbox/);
  });

  it("still formats as ICU, plurals included", () => {
    const messages = pseudoCatalogue({ Library: { count: "{count, plural, one {# item} other {# items}}" } });
    const t = createTranslator({ locale: "en-XA", messages, namespace: "Library" });
    expect(t("count", { count: 1 })).toBe("⟦1 îîţéɱ⟧");
    expect(t("count", { count: 3 })).toBe("⟦3 îîţéɱš⟧");
  });

  it("covers every English message", () => {
    const keys = (messages: object): string[] => Object.entries(messages).flatMap(([key, value]) =>
      typeof value === "string" ? [key] : keys(value).map((child) => `${key}.${child}`));
    expect(keys(pseudoCatalogue(en))).toEqual(keys(en));
  });
});

describe("right-to-left pseudo-locale", () => {
  it("keeps English readable between right-to-left marks and brackets", () => {
    expect(pseudoRtlMessage("Save {name}")).toBe("\u200F⟦Save {name}⟧\u200F");
  });

  it("still formats as ICU, plurals included", () => {
    const messages = pseudoCatalogue({ Library: { count: "{count, plural, one {# item} other {# items}}" } }, pseudoRtlMessage);
    const t = createTranslator({ locale: "ar-XB", messages, namespace: "Library" });
    expect(t("count", { count: 1 })).toContain("⟦");
    expect(t("count", { count: 3 })).toMatch(/^\u200F⟦.+ items⟧\u200F$/);
  });
});

describe("IsolatedText", () => {
  it("puts the user text in a <bdi> and leaves the sentence's text and accessible name unmarked", () => {
    const t = createTranslator({ locale: "en", messages: en, namespace: "ItemMenu" });
    render(<Button><IsolatedText message={t("createNamed", { name: USER_TEXT })} text="مشاريع" /></Button>);
    const button = screen.getByRole("button", { name: "Create “مشاريع”" });
    expect(button.textContent).toBe("Create “مشاريع”");
    expect(button.querySelector("bdi")).toHaveTextContent("مشاريع");
  });
});

describe("locales", () => {
  it("lays Arabic, Hebrew, Persian, Urdu and ar-XB out right to left", () => {
    for (const language of ["ar", "ar-EG", "he", "fa", "ur", "ar-XB"]) expect(languageDirection(language)).toBe("rtl");
    for (const language of ["en", "fr", "en-XA", "de-DE", "ja"]) expect(languageDirection(language)).toBe("ltr");
  });

  it("never matches the browser's languages to the right-to-left pseudo-locale", () => {
    const withArabic = ["en", "ar", "ar-XB"] as const;
    expect(matchBrowserLanguage(["ar-XB", "en"], withArabic)).toBe("ar");
    expect(matchBrowserLanguage(["ar-EG", "en"], withArabic)).toBe("ar");
  });

  it("starts a browser that prefers an unreviewed language in English", () => {
    expect(UNREVIEWED_LANGUAGES).toEqual(expect.arrayContaining(["ar", "es"]));
    expect(matchBrowserLanguage(["ar-EG", "fr-FR"])).toBe("fr");
    expect(matchBrowserLanguage(["es-MX", "fr-FR"])).toBe("fr");
    expect(matchBrowserLanguage(["ar"])).toBe("en");
    expect(matchBrowserLanguage(["es-ES", "es"])).toBe("en");
    expect(matchBrowserLanguage(["es-419"], ["en", "es"])).toBe("es");
  });

  it("matches the browser's languages by base language, never to the pseudo-locale", () => {
    expect(matchBrowserLanguage(["fr-FR", "en-GB"])).toBe("fr");
    expect(matchBrowserLanguage(["de-DE", "en-GB"])).toBe("en");
    expect(matchBrowserLanguage(["en-XA"])).toBe("en");
    expect(matchBrowserLanguage(["ja"])).toBe("en");
  });

  it("formats with the browser's regional variant of the interface language", () => {
    expect(formatLocaleFor("en", ["en-GB", "en-US"])).toBe("en-GB");
    expect(formatLocaleFor("en", ["fr-FR"])).toBe("en");
    expect(formatLocaleFor("en-XA", ["de-DE", "en-AU"])).toBe("en-AU");
  });
});

describe("language init script", () => {
  it("applies a saved language before the first paint", () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "en-XA");
    window.eval(LANGUAGE_INIT_SCRIPT);
    expect(document.documentElement.lang).toBe("en-XA");
    expect(document.documentElement.dir).toBe("ltr");
  });

  it("sets dir for a right-to-left saved language", () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "ar-XB");
    window.eval(LANGUAGE_INIT_SCRIPT);
    expect(document.documentElement.lang).toBe("ar-XB");
    expect(document.documentElement.dir).toBe("rtl");
  });

  it("ignores an unknown saved value and agrees with matchBrowserLanguage", () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "klingon");
    stubBrowserLanguages(["fr-FR", "en-GB"]);
    document.documentElement.lang = "";
    window.eval(LANGUAGE_INIT_SCRIPT);
    expect(document.documentElement.lang).toBe(matchBrowserLanguage(["fr-FR", "en-GB"]));
  });

  it("keeps an unreviewed language for a browser that only prefers it, but honours it once chosen", () => {
    stubBrowserLanguages(["ar-EG"]);
    document.documentElement.lang = "";
    window.eval(LANGUAGE_INIT_SCRIPT);
    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.dir).toBe("ltr");
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "ar");
    window.eval(LANGUAGE_INIT_SCRIPT);
    expect(document.documentElement.lang).toBe("ar");
    expect(document.documentElement.dir).toBe("rtl");
    stubBrowserLanguages(["es-ES"]);
    localStorage.clear();
    window.eval(LANGUAGE_INIT_SCRIPT);
    expect(document.documentElement.lang).toBe("en");
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "es");
    window.eval(LANGUAGE_INIT_SCRIPT);
    expect(document.documentElement.lang).toBe("es");
    expect(document.documentElement.dir).toBe("ltr");
  });

  it("survives a browser that reports no language", () => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(undefined as unknown as string[]);
    vi.spyOn(navigator, "language", "get").mockReturnValue(undefined as unknown as string);
    document.documentElement.lang = "";
    expect(() => window.eval(LANGUAGE_INIT_SCRIPT)).not.toThrow();
    expect(document.documentElement.lang).toBe("en");
    expect(() => render(<Probe />)).not.toThrow();
  });

  it.each([
    ["/fr/help/notes", "en", "fr", "ltr"],
    ["/fr/about", "en-XA", "fr", "ltr"],
    ["/about", "fr", "en", "ltr"],
    ["/about", "ar-XB", "en", "ltr"],
    ["/blog/project-research", "fr", "en", "ltr"],
    ["/fr/settings", "en-XA", "en-XA", "ltr"],
    ["/settings", "fr", "fr", "ltr"],
    ["/settings", "ar-XB", "ar-XB", "rtl"],
    ["/ar/about", "fr", "ar", "rtl"],
    ["/about", "ar", "en", "ltr"],
    ["/settings", "ar", "ar", "rtl"],
    ["/es/about", "ar", "es", "ltr"],
    ["/about", "es", "en", "ltr"],
    ["/settings", "es", "es", "ltr"],
  ])("on %s with %s saved, sets %s (%s)", (pathname, saved, expected, dir) => {
    visit(pathname);
    localStorage.setItem(LANGUAGE_STORAGE_KEY, saved);
    window.eval(LANGUAGE_INIT_SCRIPT);
    expect(document.documentElement.lang).toBe(expected);
    expect(document.documentElement.dir).toBe(dir);
  });

  it("survives blocked storage", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    expect(() => window.eval(LANGUAGE_INIT_SCRIPT)).not.toThrow();
    expect(document.documentElement.lang).toBe("en");
  });
});

function Probe() {
  const t = useTranslations("ThemeControl");
  const locale = useFormatLocale();
  // @ts-expect-error -- keys are checked against the English catalogue
  void (() => t("missing"));
  return <p data-locale={locale}>{t("switchToDark")}</p>;
}

describe("useTranslations", () => {
  it("renders English by default", () => {
    render(<Probe />);
    expect(screen.getByText("Switch to dark theme")).toBeInTheDocument();
  });

  it("follows a language override", () => {
    render(<LanguageOverrideContext value="en-XA"><Probe /></LanguageOverrideContext>);
    expect(screen.getByText(pseudoMessage("Switch to dark theme"))).toBeInTheDocument();
  });

  it("leaves the host page's <html lang> alone under an override", () => {
    // The extension drawer renders on other sites with an override; their lang is not ours to set.
    document.documentElement.lang = "de";
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "fr");
    render(<LanguageOverrideContext value="en"><Probe /></LanguageOverrideContext>);
    act(() => { window.dispatchEvent(new StorageEvent("storage", { key: LANGUAGE_STORAGE_KEY })); });
    expect(document.documentElement.lang).toBe("de");
    expect(screen.getByText("Switch to dark theme")).toBeInTheDocument();
  });

  it("re-renders when the preference changes and keeps the browser's region for formatting", () => {
    stubBrowserLanguages(["en-GB"]);
    render(<Probe />);
    act(() => setLanguagePreference("en-XA"));
    expect(document.documentElement.lang).toBe("en-XA");
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("en-XA");
    act(() => setLanguagePreference("ar-XB"));
    expect(document.documentElement.dir).toBe("rtl");
    expect(screen.getByText(pseudoRtlMessage("Switch to dark theme"))).toBeInTheDocument();
    act(() => setLanguagePreference("en-XA"));
    expect(document.documentElement.dir).toBe("ltr");
    expect(screen.getByText(pseudoMessage("Switch to dark theme"))).toHaveAttribute("data-locale", "en-GB");
  });
});

function BaseUiDirection() {
  return <output>{useDirection()}</output>;
}

describe("LanguageDirectionProvider", () => {
  it("gives Base UI the interface direction", () => {
    render(<RouteLanguageProvider><LanguageDirectionProvider><BaseUiDirection /></LanguageDirectionProvider></RouteLanguageProvider>);
    expect(screen.getByRole("status")).toHaveTextContent("ltr");
    act(() => setLanguagePreference("ar-XB"));
    expect(screen.getByRole("status")).toHaveTextContent("rtl");
  });

  it("keeps a website page left to right whatever the app language", () => {
    visit("/about");
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "ar-XB");
    render(<RouteLanguageProvider><LanguageDirectionProvider><BaseUiDirection /></LanguageDirectionProvider></RouteLanguageProvider>);
    expect(screen.getByRole("status")).toHaveTextContent("ltr");
  });
});

function HelpLink() {
  return <a href={useSitePath()("/help/notes#write")}>help</a>;
}

describe("website pages", () => {
  it("render their URL's language and keep it when the saved one changes", () => {
    visit("/fr/about");
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "en");
    document.documentElement.lang = "fr";
    render(<RouteLanguageProvider><Probe /><HelpLink /></RouteLanguageProvider>);
    expect(screen.getByText(fr.ThemeControl.switchToDark)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "help" })).toHaveAttribute("href", "/fr/help/notes#write");
    expect(document.documentElement.lang).toBe("fr");
    act(() => setLanguagePreference("ar-XB"));
    expect(document.documentElement.lang).toBe("fr");
    expect(document.documentElement.dir).toBe("ltr");
    expect(screen.getByText(fr.ThemeControl.switchToDark)).toBeInTheDocument();
  });

  it("hand <html lang> back to the saved language when the app opens", () => {
    visit("/fr/about");
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "ar-XB");
    document.documentElement.lang = "fr";
    const { rerender } = render(<RouteLanguageProvider><Probe /></RouteLanguageProvider>);
    visit("/");
    rerender(<RouteLanguageProvider><Probe /></RouteLanguageProvider>);
    act(() => syncDocumentLanguage("/"));
    expect(document.documentElement.lang).toBe("ar-XB");
    expect(document.documentElement.dir).toBe("rtl");
    expect(screen.getByText(pseudoRtlMessage("Switch to dark theme"))).toBeInTheDocument();
  });

  it("are linked in the app's language from the app", () => {
    visit("/settings");
    render(<HelpLink />);
    expect(screen.getByRole("link", { name: "help" })).toHaveAttribute("href", "/help/notes#write");
    act(() => setLanguagePreference("fr"));
    expect(screen.getByRole("link", { name: "help" })).toHaveAttribute("href", "/fr/help/notes#write");
  });

  it("translate on the server in the page's language", () => {
    expect(getTranslations("fr", "ThemeControl")("switchToDark")).toBe(fr.ThemeControl.switchToDark);
    expect(getTranslations("en", "ContactForm")("rateLimitedRetry", { minutes: 1 })).toContain("in 1 minute.");
    // @ts-expect-error -- keys are checked against the English catalogue
    void (() => getTranslations("en", "ThemeControl")("missing"));
  });
});

describe("LanguageSetting", () => {
  it("is hidden while only one language is available", () => {
    const { container } = render(<LanguageSetting languages={["en"]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("switches the interface language", () => {
    render(<><LanguageSetting languages={["en", "en-XA"]} /><ThemeControl /></>);
    expect(screen.getByRole("button", { name: "Theme" })).toHaveTextContent("Light theme");
    fireEvent.click(screen.getByRole("combobox", { name: /Language/ }));
    const option = screen.getByRole("option", { name: "Pseudo-locale (en-XA)" });
    fireEvent.pointerDown(option, { pointerType: "mouse", button: 0 });
    fireEvent.pointerUp(option, { pointerType: "mouse", button: 0 });
    fireEvent.click(option);
    expect(screen.getByRole("button", { name: pseudoMessage("Theme") })).toHaveTextContent(pseudoMessage("Light theme"));
    expect(document.documentElement.lang).toBe("en-XA");
  });
});
