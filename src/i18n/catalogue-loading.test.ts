import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Messages } from "./messages/en";

// The browser build: no translated catalogue is bundled, and each import waits until the test lets it finish.
const imports = vi.hoisted(() => new Map<string, { resolve: (messages: unknown) => void; reject: (error: unknown) => void }>());
vi.mock("@/i18n/catalogue-loader", () => ({
  bundledCatalogues: {},
  importCatalogue: vi.fn((language: string) => new Promise((resolve, reject) => imports.set(language, { resolve, reject }))),
}));

const { catalogue, loadCatalogue, loadedCatalogue } = await import("./catalogue");
const { LANGUAGE_STORAGE_KEY, getLanguageSnapshot, setLanguagePreference } = await import("./locale-preference");
const { en } = await import("./messages/en");
const { fr } = await import("./messages/fr");
const { es } = await import("./messages/es");
const { ar } = await import("./messages/ar");

async function finishImport(language: string, messages: Messages) {
  imports.get(language)?.resolve(messages);
  await vi.waitFor(() => expect(loadedCatalogue(language as "fr")).toBe(messages));
}

/** Fails the import and the second try that follows it. */
async function failImport(language: string) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    await vi.waitFor(() => expect(imports.get(language)).toBeDefined());
    const pending = imports.get(language);
    imports.delete(language);
    pending?.reject(new Error("offline"));
  }
}

describe("catalogues loaded on demand", () => {
  beforeEach(() => {
    document.documentElement.lang = "en";
    document.documentElement.dir = "ltr";
  });
  afterEach(() => localStorage.clear());

  it("has English at hand and fetches another language once", async () => {
    expect(loadedCatalogue("en")).toBe(en);
    expect(loadedCatalogue("fr")).toBeUndefined();
    expect(catalogue("fr")).toBe(en);
    expect(loadCatalogue("fr")).toBe(loadCatalogue("fr"));
    await finishImport("fr", fr);
    expect(catalogue("fr")).toBe(fr);
  });

  it("switches <html lang> and the snapshot together, once the chosen language has loaded", async () => {
    setLanguagePreference("ar");
    expect(document.documentElement.lang).toBe("en");
    expect(getLanguageSnapshot()).toBe("en");
    // A later choice wins over one still loading.
    setLanguagePreference("es");
    await finishImport("es", es);
    expect(document.documentElement.lang).toBe("es");
    expect(getLanguageSnapshot()).toBe("es");
    // Arabic fails to load: the page keeps showing Spanish, left to right, rather than falling back to English.
    await failImport("ar");
    await expect(loadCatalogue("ar")).resolves.toBe(en);
    expect(loadedCatalogue("ar")).toBeUndefined();
    expect(document.documentElement.dir).toBe("ltr");
    document.documentElement.lang = "ar";
    expect(getLanguageSnapshot()).toBe("es");
  });

  it("changes nothing when the chosen language fails to load, and fetches it again on the next choice", async () => {
    expect(getLanguageSnapshot()).toBe("en");
    setLanguagePreference("ar");
    await failImport("ar");
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.dir).toBe("ltr");
    expect(getLanguageSnapshot()).toBe("en");
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBeNull();

    setLanguagePreference("ar");
    expect(imports.get("ar")).toBeDefined();
    await finishImport("ar", ar);
    await vi.waitFor(() => expect(document.documentElement.lang).toBe("ar"));
    expect(document.documentElement.dir).toBe("rtl");
    expect(getLanguageSnapshot()).toBe("ar");
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("ar");
  });
});
