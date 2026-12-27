import { act, fireEvent, render, screen } from "@testing-library/react";
import { Suspense, startTransition, useState } from "react";
import { expect, test, vi } from "vitest";
import type { Language } from "./locales";

// The browser build: no translated catalogue is bundled, and each import settles as the test says, moments after it starts.
const imports = vi.hoisted(() => new Map<string, () => Promise<unknown>>());
vi.mock("@/i18n/catalogue-loader", () => ({
  bundledCatalogues: {},
  importCatalogue: (language: string) => imports.get(language)!(),
}));

const { requestCatalogue } = await import("./catalogue");
const { RouteLanguageContext, useTranslations } = await import("./use-translations");
const { en } = await import("./messages/en");
const { fr } = await import("./messages/fr");
const { es } = await import("./messages/es");
const { ar } = await import("./messages/ar");

function Text() {
  return <p>{useTranslations("ItemPageHeader")("library")}</p>;
}
/** A page whose language comes from its address, moving to another language as Next does: in a transition. */
function Page({ to }: { to: Language }) {
  const [language, setLanguage] = useState<Language>("en");
  return <RouteLanguageContext value={language}>
    <a href="#next" onClick={() => startTransition(() => setLanguage(to))}>Next page</a>
    <Suspense fallback="Loading">{language === "en" ? null : <Text />}</Suspense>
  </RouteLanguageContext>;
}

async function openNextPage() {
  await act(async () => fireEvent.click(screen.getByRole("link", { name: "Next page" })));
}

test("a component resumes when its catalogue arrives just after it started waiting", async () => {
  imports.set("fr", () => Promise.resolve(fr));
  // React recovers from the error by rendering the whole page again, so the text alone would not show it.
  const onRecoverableError = vi.fn();
  render(<Page to="fr" />, { onRecoverableError });
  // React checks a waiting component once more, moments later. With the catalogue there by then, it resumes the
  // component where it stopped instead of starting it over, so the hooks after the wait must run as they would have.
  await openNextPage();
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(screen.getByText(fr.ItemPageHeader.library)).toBeVisible();
});

test("a page keeps its language when the first request for its catalogue is dropped", async () => {
  let requests = 0;
  imports.set("ar", () => { requests += 1; return requests === 1 ? Promise.reject(new Error("aborted")) : Promise.resolve(ar); });
  render(<Page to="ar" />);
  await openNextPage();
  expect(screen.getByText(ar.ItemPageHeader.library)).toBeVisible();
  expect(requests).toBe(2);
});

test("a catalogue that failed to load shows English, then its own text once a later fetch works", async () => {
  imports.set("es", () => Promise.reject(new Error("offline")));
  const { unmount } = render(<Page to="es" />);
  await openNextPage();
  expect(screen.getByText(en.ItemPageHeader.library)).toBeVisible();
  unmount();

  imports.set("es", () => Promise.resolve(es));
  await expect(requestCatalogue("es")).resolves.toBe(true);
  render(<RouteLanguageContext value="es"><Text /></RouteLanguageContext>);
  expect(screen.getByText(es.ItemPageHeader.library)).toBeVisible();
});
