import { describe, expect, test } from "vitest";
import { isWebsitePathname, siteLanguageFor, siteLanguageOf, sitePath } from "./website-routes";

test.each([
  "/about", "/help", "/help/storage-and-backups", "/contact", "/changelog",
  "/privacy", "/licenses", "/fr/licenses", "/extension-privacy", "/blog", "/blog/design-references",
  "/fr/about", "/fr/help", "/fr/help/storage-and-backups", "/fr/blog/design-references",
  "/ar/about", "/ar/help/storage-and-backups",
  "/es/about", "/es/help/storage-and-backups",
])("%s uses the scrollable website layout", (pathname) => {
  expect(isWebsitePathname(pathname)).toBe(true);
});

test.each(["/", "/settings", "/items/one", "/blogger", "/helpful", "/contact-card", "/fr", "/fr/settings", "/fr/helpful", "/french/about", "/ar", "/ar/settings", "/es", "/es/settings"])(
  "%s keeps the app layout", (pathname) => {
    expect(isWebsitePathname(pathname)).toBe(false);
  },
);

describe("site languages", () => {
  test("a page's language comes from its URL", () => {
    expect(siteLanguageOf("/help/notes")).toBe("en");
    expect(siteLanguageOf("/fr/help/notes")).toBe("fr");
    expect(siteLanguageOf("/ar/help/notes")).toBe("ar");
    expect(siteLanguageOf("/es/help/notes")).toBe("es");
    expect(siteLanguageOf("/settings")).toBeNull();
  });

  test("sitePath prefixes website pages only", () => {
    expect(sitePath("en", "/help/notes#write")).toBe("/help/notes#write");
    expect(sitePath("fr", "/help/notes#write")).toBe("/fr/help/notes#write");
    expect(sitePath("fr", "/about?ref=x")).toBe("/fr/about?ref=x");
    expect(sitePath("fr", "/")).toBe("/");
    expect(sitePath("fr", "/settings#backup-heading")).toBe("/settings#backup-heading");
  });

  test("interface languages without a website translation read the English site", () => {
    expect(siteLanguageFor("fr")).toBe("fr");
    expect(siteLanguageFor("ar")).toBe("ar");
    expect(siteLanguageFor("es")).toBe("es");
    expect(siteLanguageFor("ar-XB")).toBe("en");
    expect(siteLanguageFor("en-XA")).toBe("en");
  });
});
