import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Messages } from "./messages/en";

// The browser build: no translated catalogue is bundled, and each import waits until the test lets it finish.
const imports = vi.hoisted(() => new Map<string, { resolve: (messages: unknown) => void; reject: (error: unknown) => void }>());
vi.mock("@/i18n/catalogue-loader", () => ({
  bundledCatalogues: {},
  importCatalogue: vi.fn((language: string) => new Promise((resolve, reject) => imports.set(language, { resolve, reject }))),
}));

const { catalogue, loadCatalogue, loadedCatalogue } = await import("./catalogue");
const { getLanguageSnapshot, setLanguagePreference } = await import("./locale-preference");
const { en } = await import("./messages/en");
const { fr } = await import("./messages/fr");
const { es } = await import("./messages/es");

async function finishImport(language: string, messages: Messages) {
  imports.get(language)?.resolve(messages);
  await vi.waitFor(() => expect(loadedCatalogue(language as "fr")).toBe(messages));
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
    imports.get("ar")?.reject(new Error("offline"));
    await expect(loadCatalogue("ar")).resolves.toBe(en);
    expect(loadedCatalogue("ar")).toBeUndefined();
    expect(document.documentElement.dir).toBe("ltr");
    document.documentElement.lang = "ar";
    expect(getLanguageSnapshot()).toBe("es");
  });
});
