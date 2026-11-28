import { describe, expect, test } from "vitest";
import { isWebsitePathname, siteLanguageFor, siteLanguageOf, sitePath } from "./website-routes";

test.each([
  "/about", "/help", "/help/storage-and-backups", "/contact", "/changelog",
  "/privacy", "/extension-privacy", "/blog", "/blog/design-references",
  "/fr/about", "/fr/help", "/fr/help/storage-and-backups", "/fr/blog/design-references",
])("%s uses the scrollable website layout", (pathname) => {
  expect(isWebsitePathname(pathname)).toBe(true);
});

test.each(["/", "/settings", "/items/one", "/blogger", "/helpful", "/contact-card", "/fr", "/fr/settings", "/fr/helpful", "/french/about"])(
  "%s keeps the app layout", (pathname) => {
    expect(isWebsitePathname(pathname)).toBe(false);
  },
);

describe("site languages", () => {
  test("a page's language comes from its URL", () => {
    expect(siteLanguageOf("/help/notes")).toBe("en");
    expect(siteLanguageOf("/fr/help/notes")).toBe("fr");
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
    expect(siteLanguageFor("en-XA")).toBe("en");
  });
});
